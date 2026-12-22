import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, sessions } from "@/db/schema";
import { logAudit, requireAdmin } from "@/lib/admin";
import { ApiError, fail, readJson, validId } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const actor = await requireAdmin();
    const body = await readJson(req);
    const targetId = body.userId;

    if (body.status !== "active" && body.status !== "suspended") {
      throw new ApiError("Invalid status. Expected 'active' or 'suspended'.");
    }
    const status = body.status;

    if (!validId(targetId)) {
      throw new ApiError("Invalid user identifier.");
    }
    if (targetId === actor.id && status === "suspended") {
      throw new ApiError("You cannot suspend your own admin account.", 400);
    }

    const [updated] = await db
      .update(profiles)
      .set({ status })
      .where(eq(profiles.id, targetId))
      .returning({ id: profiles.id, email: profiles.email, status: profiles.status });

    if (!updated) throw new ApiError("User not found.", 404);

    if (status === "suspended") {
      await db.delete(sessions).where(eq(sessions.userId, targetId));
    }

    await logAudit(
      actor,
      `user.${status}`,
      "profile",
      updated.id,
      `Set status to ${status} for ${updated.email || updated.id}${status === "suspended" ? " (sessions revoked)" : ""}`,
    );

    return Response.json({ ok: true, user: updated });
  } catch (e) {
    return fail(e);
  }
}
