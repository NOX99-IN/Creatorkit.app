import { eq } from "drizzle-orm";
import { db } from "@/db";
import { supportRequests } from "@/db/schema";
import { logAudit, requireAdmin } from "@/lib/admin";
import { ApiError, fail, readJson, validId } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const actor = await requireAdmin();
    const body = await readJson(req);
    const id = body.id;
    if (
      body.status !== "open" &&
      body.status !== "in_progress" &&
      body.status !== "resolved"
    ) {
      throw new ApiError(
        "Invalid ticket status. Expected 'open', 'in_progress', or 'resolved'.",
      );
    }
    const status = body.status;

    if (!validId(id)) throw new ApiError("Invalid support request ID.");

    const [updated] = await db
      .update(supportRequests)
      .set({ status })
      .where(eq(supportRequests.id, id))
      .returning();

    if (!updated) throw new ApiError("Support request not found.", 404);

    await logAudit(
      actor,
      "support.status",
      "support_request",
      updated.id,
      `Updated ticket "${updated.subject}" to ${status}`,
    );

    return Response.json({ ok: true, ticket: updated });
  } catch (e) {
    return fail(e);
  }
}
