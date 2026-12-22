import { db } from "@/db";
import * as s from "@/db/schema";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import {
  ApiError,
  fail,
  getAppOrigin,
  getClientIp,
  hostedAuth,
  identity,
  isSecureRequest,
  openSession,
  passwordHash,
  passwordMatches,
  rateLimit,
  readJson,
  requireUser,
  revokeSession,
  supabase,
  textValue,
} from "@/lib/server";
import { loadWorkspace } from "@/lib/workspace";
import { createDemo } from "@/lib/demo";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    const b = await readJson(req),
      jar = await cookies();
    const ip = getClientIp(req);
    if (b.action === "bootstrap" || b.action === "demo") {
      let id = await identity();
      if (
        !id &&
        b.action === "bootstrap" &&
        (jar.get("ck_signed_out") || jar.get("ck_session"))
      )
        return Response.json({ signedOut: true });
      if (!id) {
        await rateLimit(`demo:${ip}`, 100, 60);
        id = await createDemo();
        await openSession(id, req);
      }
      return Response.json({ workspace: await loadWorkspace(id) });
    }
    if (b.action === "logout") {
      try {
        if (hostedAuth) await (await supabase()).auth.signOut({ scope: "local" });
      } catch (err) {
        console.error(
          "[CreatorKit] Supabase logout failed:",
          err instanceof Error ? err.message : "unknown",
        );
      } finally {
        await revokeSession();
        jar.set("ck_signed_out", "1", {
          httpOnly: true,
          path: "/",
          sameSite: "lax",
          secure: isSecureRequest(req),
          maxAge: 2592000,
        });
      }
      return Response.json({ ok: true });
    }
    if (b.action === "password") {
      const id = await requireUser();
      await rateLimit(`password:${id}`, 8);
      const [p] = await db
        .select()
        .from(s.profiles)
        .where(eq(s.profiles.id, id));
      const old =
          typeof b.currentPassword === "string" ? b.currentPassword : "",
        next = typeof b.password === "string" ? b.password : "";
      if (!p || p.isDemo)
        throw new ApiError("Create an account to set a password.");
      if (next.length < 8 || next.length > 128 || old.length > 128)
        throw new ApiError("Use a password between 8 and 128 characters.");
      if (p.provider === "supabase") {
        const client = await supabase();
        const { error } = await client.auth.signInWithPassword({
          email: p.email!,
          password: old,
        });
        if (error) throw new ApiError("Your current password is incorrect.");
        const result = await client.auth.updateUser({ password: next });
        if (result.error) throw new ApiError(result.error.message);
      } else {
        const [c] = await db
          .select()
          .from(s.credentials)
          .where(eq(s.credentials.userId, id));
        if (!c || !(await passwordMatches(old, c.passwordHash)))
          throw new ApiError("Your current password is incorrect.");
        await db
          .update(s.credentials)
          .set({ passwordHash: await passwordHash(next) })
          .where(eq(s.credentials.userId, id));
        await db.delete(s.sessions).where(eq(s.sessions.userId, id));
        await openSession(id, req);
      }
      return Response.json({ ok: true });
    }
    if (b.action === "resend") {
      if (!hostedAuth)
        throw new ApiError("Email verification is not enabled on this server.");
      const email = textValue(b.email, 254, true).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new ApiError("Enter a valid email address.");
      await rateLimit(`resend:${email}`, 5, 15);
      await rateLimit(`resend-ip:${ip}`, 20, 15);
      const client = await supabase();
      const origin = getAppOrigin(req);
      const { error } = await client.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: `${origin}/auth/callback` },
      });
      if (error) {
        console.error("[CreatorKit] resend error:", error.message);
      }
      return Response.json({
        message:
          "If that email is registered and unverified, a fresh confirmation link has been sent. Please check your inbox and spam folder.",
      });
    }
    if (!["signup", "signin"].includes(String(b.action)))
      throw new ApiError("Unknown account action.");
    const email = textValue(b.email, 254, true).toLowerCase();
    const password = typeof b.password === "string" ? b.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new ApiError("Enter a valid email address.");
    if (
      password.length > 128 ||
      !password ||
      (b.action === "signup" && password.length < 8)
    )
      throw new ApiError("Use a password between 8 and 128 characters.");
    await rateLimit(`auth:${email}`, 12);
    await rateLimit(`auth-ip:${ip}`, 80);
    const name = b.action === "signup" ? textValue(b.name, 80, true) : "";
    let id: string;
    if (hostedAuth) {
      const client = await supabase();
      const origin = getAppOrigin(req);
      const result =
        b.action === "signup"
          ? await client.auth.signUp({
              email,
              password,
              options: {
                data: { name },
                emailRedirectTo: `${origin}/auth/callback`,
              },
            })
          : await client.auth.signInWithPassword({ email, password });
      if (result.error) {
        const msg = result.error.message || "";
        const code = (result.error as { code?: string }).code || "";
        if (
          b.action === "signin" &&
          (code === "email_not_confirmed" || /email not confirmed/i.test(msg))
        ) {
          return Response.json(
            {
              error:
                "Please verify your email before signing in. Check your inbox and spam folder for the confirmation link.",
              code: "email_not_confirmed",
            },
            { status: 403 },
          );
        }
        throw new ApiError(
          b.action === "signin"
            ? "The email or password is incorrect."
            : result.error.message,
          b.action === "signin" ? 401 : 400,
        );
      }
      if (!result.data.session || !result.data.user)
        return Response.json({
          message:
            "Check your inbox to verify your email, then sign in to your workspace.",
        });
      const verified = await client.auth.getUser();
      if (!verified.data.user)
        throw new ApiError("Could not verify your account.", 401);
      id = verified.data.user.id;
      const [existingProfile] = await db
        .select({ status: s.profiles.status })
        .from(s.profiles)
        .where(eq(s.profiles.id, id))
        .limit(1);
      if (existingProfile?.status === "suspended") {
        await client.auth.signOut({ scope: "local" });
        throw new ApiError(
          "Your account has been suspended. Please contact support.",
          403,
        );
      }
      await db.transaction(async (tx) => {
        await tx
          .insert(s.profiles)
          .values({
            id,
            email,
            name:
              name ||
              String(
                verified.data.user?.user_metadata.name || email.split("@")[0],
              ),
            provider: "supabase",
          })
          .onConflictDoNothing();
        await tx
          .insert(s.settings)
          .values({ userId: id })
          .onConflictDoNothing();
      });
      await revokeSession();
      jar.delete("ck_signed_out");
    } else if (b.action === "signup") {
      const [existing] = await db
        .select({ id: s.profiles.id })
        .from(s.profiles)
        .where(eq(s.profiles.email, email));
      if (existing)
        throw new ApiError(
          "Unable to create an account with this email. Try signing in.",
          409,
        );
      const stored = await passwordHash(password);
      id = await db.transaction(async (tx) => {
        const [p] = await tx
          .insert(s.profiles)
          .values({ name, email })
          .returning({ id: s.profiles.id });
        await tx
          .insert(s.credentials)
          .values({ userId: p.id, passwordHash: stored });
        await tx
          .insert(s.settings)
          .values({
            userId: p.id,
            workspaceName: `${name.split(" ")[0]}’s workspace`,
          });
        return p.id;
      });
      await openSession(id, req);
    } else {
      const [p] = await db
        .select({
          id: s.profiles.id,
          status: s.profiles.status,
          password: s.credentials.passwordHash,
        })
        .from(s.profiles)
        .innerJoin(s.credentials, eq(s.profiles.id, s.credentials.userId))
        .where(eq(s.profiles.email, email));
      const valid = await passwordMatches(
        password,
        p?.password || "invalid-user-salt:" + "00".repeat(64),
      );
      if (!p || !valid)
        throw new ApiError("The email or password is incorrect.", 401);
      if (p.status === "suspended")
        throw new ApiError(
          "Your account has been suspended. Please contact support.",
          403,
        );
      id = p.id;
      await openSession(id, req);
    }
    return Response.json({ workspace: await loadWorkspace(id) });
  } catch (error) {
    return fail(error);
  }
}
