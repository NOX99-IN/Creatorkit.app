import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { paymentEvents } from "@/db/schema";
import { fail, requireUser } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const userId = await requireUser();

    const rows = await db
      .select({
        id: paymentEvents.id,
        provider: paymentEvents.provider,
        eventType: paymentEvents.eventType,
        subscriptionId: paymentEvents.subscriptionId,
        status: paymentEvents.status,
        payloadSummary: paymentEvents.payloadSummary,
        createdAt: paymentEvents.createdAt,
      })
      .from(paymentEvents)
      .where(eq(paymentEvents.userId, userId))
      .orderBy(desc(paymentEvents.createdAt))
      .limit(50);

    return Response.json(
      { events: rows },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}
