import { desc } from "drizzle-orm";
import { db } from "@/db";
import { appReleases } from "@/db/schema";
import { logAudit, requireAdmin } from "@/lib/admin";
import { ApiError, fail, readJson, textValue } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const releases = await db
      .select()
      .from(appReleases)
      .orderBy(desc(appReleases.createdAt))
      .limit(100);
    return Response.json(
      { releases },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const actor = await requireAdmin();
    const body = await readJson(req);

    const platform = textValue(body.platform, 32, true);
    if (!["web", "android", "windows", "macos"].includes(platform)) {
      throw new ApiError("Invalid platform.");
    }
    const version = textValue(body.version, 32, true);
    const status = textValue(body.status, 32, true);
    if (!["Available", "Coming soon", "Install in browser"].includes(status)) {
      throw new ApiError("Invalid release status.");
    }
    const fileType = textValue(body.fileType, 80, true);
    const fileSize = textValue(body.fileSize, 40) || null;
    const sha256 = textValue(body.sha256, 128) || null;
    if (sha256 && !/^[a-f0-9]{64}$/i.test(sha256)) {
      throw new ApiError("SHA-256 must be a 64-character hexadecimal string.");
    }
    const downloadUrl = textValue(body.downloadUrl, 500) || null;
    if (downloadUrl) {
      let parsed: URL;
      try {
        parsed = new URL(downloadUrl);
      } catch {
        throw new ApiError("Invalid download URL.");
      }
      if (parsed.protocol !== "https:" || !parsed.hostname) {
        throw new ApiError("Download URL must use https://");
      }
    }
    const notes = textValue(body.notes, 2000);

    const [created] = await db
      .insert(appReleases)
      .values({
        platform,
        version,
        status,
        fileType,
        fileSize,
        sha256,
        downloadUrl,
        notes,
        releasedAt: status === "Available" ? new Date().toISOString() : null,
      })
      .returning();

    await logAudit(
      actor,
      "release.create",
      "app_release",
      created.id,
      `Recorded ${platform} v${version} (${status})`,
    );

    return Response.json({ ok: true, release: created }, { status: 201 });
  } catch (e) {
    return fail(e);
  }
}
