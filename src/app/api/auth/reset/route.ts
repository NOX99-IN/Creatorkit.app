import { randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import {
  ApiError,
  fail,
  getAppOrigin,
  getClientIp,
  hash,
  hostedAuth,
  passwordHash,
  rateLimit,
  readJson,
  supabase,
  textValue,
} from "@/lib/server";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

const GENERIC_RESET_MESSAGE =
  "If an account exists for that email, we’ve sent a password reset link. Check your inbox and spam folder.";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TTL_MS = 30 * 60 * 1000;

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export async function POST(req: Request) {
  try {
    const b = await readJson(req);
    const ip = getClientIp(req);

    if (b.action === "request") {
      const email = textValue(b.email, 254, true).toLowerCase();
      if (!EMAIL_PATTERN.test(email)) {
        throw new ApiError("Enter a valid email address.");
      }

      await rateLimit(`reset-req:${email}`, 5, 15);
      await rateLimit(`reset-req-ip:${ip}`, 20, 15);

      const origin = getAppOrigin(req);

      if (hostedAuth) {
        try {
          const client = await supabase();
          await client.auth.resetPasswordForEmail(email, {
            redirectTo: `${origin}/auth/callback?type=recovery`,
          });
        } catch (error) {
          console.error(
            "[CreatorKit Reset] Supabase reset request failed:",
            error instanceof Error ? error.message : "unknown error",
          );
        }
        // Always return the same generic response to prevent user enumeration.
        return Response.json({ ok: true, message: GENERIC_RESET_MESSAGE });
      }

      const [profile] = await db
        .select({
          id: s.profiles.id,
          name: s.profiles.name,
          email: s.profiles.email,
        })
        .from(s.profiles)
        .where(
          and(
            eq(s.profiles.email, email),
            eq(s.profiles.isDemo, false),
            eq(s.profiles.provider, "local"),
          ),
        )
        .limit(1);

      if (profile?.email) {
        const token = randomBytes(32).toString("hex");
        const expiresAt = new Date(Date.now() + RESET_TTL_MS);

        await db.insert(s.passwordResetTokens).values({
          tokenDigest: hash(token),
          userId: profile.id,
          expiresAt,
        });

        const resetUrl = `${origin}/reset-password?token=${token}`;
        const safeName = profile.name.replace(/[\r\n]+/g, " ").trim() || "there";
        const safeHtmlName = escapeHtml(safeName);
        const result = await sendEmail({
          to: profile.email,
          subject: "Reset your CreatorKit password",
          text: [
            `Hi ${safeName},`,
            "",
            "We received a request to reset your CreatorKit password.",
            `Use the link below within 30 minutes to choose a new password:`,
            resetUrl,
            "",
            "If you didn't request this, you can safely ignore this email.",
          ].join("\n"),
          html: [
            `<p>Hi ${safeHtmlName},</p>`,
            "<p>We received a request to reset your CreatorKit password.</p>",
            `<p><a href="${resetUrl}">Reset your password</a></p>`,
            "<p>This link expires in 30 minutes. If you didn’t request this, you can safely ignore this email.</p>",
          ].join(""),
        });

        if (!result.sent) {
          console.error(
            "[CreatorKit Reset] Email not sent:",
            result.reason,
          );
        }
      }

      // Always return the same generic response to prevent user enumeration.
      return Response.json({ ok: true, message: GENERIC_RESET_MESSAGE });
    }

    if (b.action === "confirm") {
      await rateLimit(`reset-confirm-ip:${ip}`, 20, 15);

      const token = typeof b.token === "string" ? b.token.trim() : "";
      const password = typeof b.password === "string" ? b.password : "";

      if (!/^[a-f0-9]{64}$/.test(token)) {
        throw new ApiError("This reset link is invalid or has expired.", 400);
      }
      if (password.length < 8 || password.length > 128) {
        throw new ApiError("Use a password between 8 and 128 characters.", 400);
      }

      const tokenDigest = hash(token);
      const now = new Date();
      const [candidate] = await db
        .select({
          userId: s.passwordResetTokens.userId,
        })
        .from(s.passwordResetTokens)
        .where(
          and(
            eq(s.passwordResetTokens.tokenDigest, tokenDigest),
            isNull(s.passwordResetTokens.usedAt),
            gt(s.passwordResetTokens.expiresAt, now),
          ),
        )
        .limit(1);

      if (!candidate) {
        throw new ApiError("This reset link is invalid or has expired.", 400);
      }

      const newHash = await passwordHash(password);

      await db.transaction(async (tx) => {
        const [consumed] = await tx
          .update(s.passwordResetTokens)
          .set({ usedAt: now })
          .where(
            and(
              eq(s.passwordResetTokens.tokenDigest, tokenDigest),
              isNull(s.passwordResetTokens.usedAt),
              gt(s.passwordResetTokens.expiresAt, now),
            ),
          )
          .returning({ userId: s.passwordResetTokens.userId });

        if (!consumed) {
          throw new ApiError("This reset link is invalid or has expired.", 400);
        }

        const [profile] = await tx
          .select({
            id: s.profiles.id,
            isDemo: s.profiles.isDemo,
            provider: s.profiles.provider,
          })
          .from(s.profiles)
          .where(eq(s.profiles.id, consumed.userId))
          .limit(1);

        if (!profile || profile.isDemo || profile.provider !== "local") {
          throw new ApiError("This reset link is invalid or has expired.", 400);
        }

        const updatedCreds = await tx
          .update(s.credentials)
          .set({ passwordHash: newHash })
          .where(eq(s.credentials.userId, profile.id))
          .returning({ userId: s.credentials.userId });

        if (updatedCreds.length === 0) {
          throw new ApiError("This reset link is invalid or has expired.", 400);
        }

        await tx
          .update(s.passwordResetTokens)
          .set({ usedAt: now })
          .where(
            and(
              eq(s.passwordResetTokens.userId, profile.id),
              isNull(s.passwordResetTokens.usedAt),
            ),
          );

        await tx.delete(s.sessions).where(eq(s.sessions.userId, profile.id));
      });

      return Response.json({
        ok: true,
        message:
          "Your password has been updated. You can now sign in with your new password.",
      });
    }

    throw new ApiError("Unknown reset action.", 400);
  } catch (error) {
    return fail(error);
  }
}
