import { and, eq, lt, sql } from "drizzle-orm";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/db";
import { profiles } from "@/db/schema";

export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET || "";
  if (!secret) return false;
  const auth = req.headers.get("authorization") || "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(auth);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handleCleanup(req: Request) {
  if (!authorized(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    // Cascade deletes remove all workspace items, scripts, sessions, and private media for each expired demo profile.
    const deleted = await db
      .delete(profiles)
      .where(
        and(
          eq(profiles.isDemo, true),
          lt(profiles.createdAt, sql`${cutoff}::timestamptz`),
        ),
      )
      .returning({ id: profiles.id });

    return Response.json({
      ok: true,
      deletedDemos: deleted.length,
      cutoff,
    });
  } catch (e) {
    console.error("[CreatorKit cron] cleanup failed:", e instanceof Error ? e.message : "error");
    return Response.json({ ok: false }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return handleCleanup(req);
}

export async function POST(req: Request) {
  return handleCleanup(req);
}
