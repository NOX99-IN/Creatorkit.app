import sharp from "sharp";
import { sql, eq } from "drizzle-orm";
import { assets, profiles } from "@/db/schema";
import {
  ApiError,
  checkRequest,
  fail,
  owned,
  rateLimit,
  requireUser,
  textValue,
} from "@/lib/server";
import { effectiveLimits } from "@/lib/plans";
import { logActivity } from "@/lib/workspace";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    checkRequest(req);
    const userId = await requireUser();
    await rateLimit(`media:${userId}`, 30, 15);
    const rawLen = req.headers.get("content-length");
    if (rawLen !== null) {
      const parsedLen = Number(rawLen);
      if (!Number.isFinite(parsedLen) || parsedLen > 6 * 1024 * 1024)
        throw new ApiError("Images must be under 5 MB.", 413);
    }
    const form = await req.formData(),
      file = form.get("file");
    if (
      !(file instanceof File) ||
      file.size === 0 ||
      file.size > 5 * 1024 * 1024
    )
      throw new ApiError("Choose a JPG, PNG, or WebP image under 5 MB.");
    const buffer = Buffer.from(await file.arrayBuffer());
    let encoded: Buffer;
    try {
      const image = sharp(buffer, {
        limitInputPixels: 32000000,
        failOn: "error",
      }).timeout({ seconds: 10 });
      const meta = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(meta.format || ""))
        throw new Error();
      encoded = await image
        .rotate()
        .resize({
          width: 2400,
          height: 2400,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 88 })
        .toBuffer();
    } catch {
      throw new ApiError(
        "This image could not be read. Use a valid JPG, PNG, or WebP under 32 megapixels.",
      );
    }
    const name =
      textValue(file.name.replace(/[\x00-\x1f/\\]/g, "").slice(0, 180), 180) ||
      "Untitled image";
    const folder = textValue(form.get("folder"), 80) || "Uploads";
    const [asset] = await owned(userId, async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`);
      const [profile] = await tx
        .select({
          plan: profiles.plan,
          planStatus: profiles.planStatus,
          planRenewsAt: profiles.planRenewsAt,
        })
        .from(profiles)
        .where(eq(profiles.id, userId))
        .limit(1);
      const activePlan = effectiveLimits(
        profile?.plan,
        profile?.planStatus,
        profile?.planRenewsAt,
      );
      const [used] = await tx
        .select({ bytes: sql<string>`coalesce(sum(${assets.size}),0)::bigint::text` })
        .from(assets)
        .where(eq(assets.userId, userId));
      if (BigInt(used.bytes) + BigInt(encoded.length) > BigInt(activePlan.storageBytes)) {
        const upgradeHint =
          activePlan.id === "free"
            ? "Remove an asset or upgrade to Starter (250 MB) or Pro (1 GB)."
            : activePlan.id === "starter"
              ? "Remove an asset or upgrade to Pro for 1 GB."
              : "Remove an asset to free up space.";
        throw new ApiError(
          `Your ${activePlan.storageLabel} library limit is full. ${upgradeHint}`,
          413,
        );
      }
      const rows = await tx
        .insert(assets)
        .values({
          userId,
          name,
          folder,
          mime: "image/webp",
          size: encoded.length,
          data: encoded.toString("base64"),
        })
        .returning({ id: assets.id, name: assets.name, size: assets.size });
      await logActivity(
        tx,
        userId,
        "asset",
        "Image uploaded",
        name,
        rows[0].id,
      );
      return rows;
    });
    return Response.json(
      { asset },
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}
