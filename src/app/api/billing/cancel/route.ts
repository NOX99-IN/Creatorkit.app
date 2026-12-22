import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { ApiError, fail, rateLimit, readJson, requireUser } from "@/lib/server";
import { razorpayAuthHeader, razorpayConfigured } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await readJson(req);
    const userId = await requireUser();
    await rateLimit(`billing:cancel:${userId}`, 10, 15);

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, userId))
      .limit(1);
    if (!profile || profile.isDemo) {
      throw new ApiError("No active subscription found.", 404);
    }
    if (!profile.razorpaySubscriptionId) {
      throw new ApiError("You do not have an active Razorpay subscription.", 400);
    }
    if (profile.planStatus === "cancelled" || profile.planStatus === "cancelling") {
      return Response.json({
        ok: true,
        plan: profile.plan,
        planStatus: profile.planStatus,
        planRenewsAt: profile.planRenewsAt,
      });
    }
    if (!razorpayConfigured()) {
      throw new ApiError(
        "Billing provider is not configured on this server.",
        503,
      );
    }

    const response = await fetch(
      `https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(profile.razorpaySubscriptionId)}/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: razorpayAuthHeader(),
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ cancel_at_cycle_end: 1 }),
      },
    );

    if (!response.ok) {
      console.error("[CreatorKit Razorpay] cancel failed:", response.status);
      throw new ApiError("Could not cancel subscription right now.", 502);
    }

    // Keep paid entitlements active until current billing period ends; Razorpay webhook finalizes downgrade.
    await db
      .update(profiles)
      .set({ planStatus: "cancelling" })
      .where(eq(profiles.id, userId));

    return Response.json({
      ok: true,
      plan: profile.plan,
      planStatus: "cancelling",
      planRenewsAt: profile.planRenewsAt,
    });
  } catch (e) {
    return fail(e);
  }
}
