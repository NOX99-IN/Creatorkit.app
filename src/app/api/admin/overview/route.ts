import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  appReleases,
  assets,
  auditLogs,
  paymentEvents,
  profiles,
  supportRequests,
} from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { fail } from "@/lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();

    const [totals] = await db
      .select({
        users: sql<number>`count(*) filter (where ${profiles.isDemo} = false)::int`,
        demos: sql<number>`count(*) filter (where ${profiles.isDemo} = true)::int`,
        freeCount: sql<number>`count(*) filter (where ${profiles.isDemo} = false and ${profiles.plan} = 'free')::int`,
        starterCount: sql<number>`count(*) filter (where ${profiles.isDemo} = false and ${profiles.plan} = 'starter' and ${profiles.planStatus} = 'active')::int`,
        proActive: sql<number>`count(*) filter (where ${profiles.isDemo} = false and ${profiles.plan} = 'pro' and ${profiles.planStatus} = 'active')::int`,
      })
      .from(profiles);

    const statusRows = await db
      .select({
        status: profiles.planStatus,
        count: sql<number>`count(*)::int`,
      })
      .from(profiles)
      .where(eq(profiles.isDemo, false))
      .groupBy(profiles.planStatus);

    const subscriptionStatuses: Record<string, number> = {};
    for (const row of statusRows) {
      subscriptionStatuses[row.status || "unknown"] = Number(row.count || 0);
    }

    const [storage] = await db
      .select({
        totalBytes: sql<string>`coalesce(sum(${assets.size}), 0)::bigint`,
      })
      .from(assets);

    const [openSupport] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(supportRequests)
      .where(eq(supportRequests.status, "open"));

    const users = await db
      .select({
        id: profiles.id,
        name: profiles.name,
        email: profiles.email,
        role: profiles.role,
        status: profiles.status,
        plan: profiles.plan,
        planStatus: profiles.planStatus,
        planRenewsAt: profiles.planRenewsAt,
        isDemo: profiles.isDemo,
        createdAt: profiles.createdAt,
      })
      .from(profiles)
      .where(eq(profiles.isDemo, false))
      .orderBy(desc(profiles.createdAt))
      .limit(100);

    const payments = await db
      .select({
        id: paymentEvents.id,
        eventId: paymentEvents.eventId,
        provider: paymentEvents.provider,
        eventType: paymentEvents.eventType,
        subscriptionId: paymentEvents.subscriptionId,
        status: paymentEvents.status,
        payloadSummary: paymentEvents.payloadSummary,
        createdAt: paymentEvents.createdAt,
      })
      .from(paymentEvents)
      .orderBy(desc(paymentEvents.createdAt))
      .limit(50);

    const support = await db
      .select()
      .from(supportRequests)
      .orderBy(desc(supportRequests.createdAt))
      .limit(50);

    const releases = await db
      .select()
      .from(appReleases)
      .orderBy(desc(appReleases.createdAt))
      .limit(50);

    const audits = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(100);

    return Response.json(
      {
        stats: {
          users: totals?.users || 0,
          demos: totals?.demos || 0,
          freeCount: totals?.freeCount || 0,
          starterCount: totals?.starterCount || 0,
          proActive: totals?.proActive || 0,
          totalStorageBytes: Number(storage?.totalBytes || 0),
          subscriptionStatuses,
          openSupport: openSupport?.count || 0,
        },
        users,
        payments,
        support,
        releases,
        audits,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return fail(e);
  }
}
