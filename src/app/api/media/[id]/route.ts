import { and, eq } from "drizzle-orm";
import { assets } from "@/db/schema";
import { ApiError, fail, owned, requireUser, validId } from "@/lib/server";
export const dynamic = "force-dynamic";
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireUser();
    const { id } = await params;
    if (!validId(id)) throw new ApiError("Image not found.", 404);
    const [asset] = await owned(user, (tx) =>
      tx
        .select({ data: assets.data, mime: assets.mime })
        .from(assets)
        .where(and(eq(assets.id, id), eq(assets.userId, user)))
        .limit(1),
    );
    if (!asset) throw new ApiError("Image not found.", 404);
    const allowedMimes = new Set(["image/webp", "image/jpeg", "image/png"]);
    const safeMime = allowedMimes.has(asset.mime)
      ? asset.mime
      : "application/octet-stream";
    return new Response(new Uint8Array(Buffer.from(asset.data, "base64")), {
      headers: {
        "Content-Type": safeMime,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Cross-Origin-Resource-Policy": "same-origin",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Content-Disposition": "inline",
      },
    });
  } catch (e) {
    return fail(e);
  }
}
