import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { ApiError, fail, rateLimit, readJson, requireUser } from "@/lib/server";
import { razorpayAuthHeader, razorpayConfigured } from "@/lib/razorpay";
import { BILLING_ENABLED, isPlanActive, type PlanId } from "@/lib/plans";

export const dynamic = "force-dynamic";

type PaidPlanId = Exclude<PlanId, "free">;
type BillingInterval = "monthly" | "yearly";

function resolveRazorpayPlanId(
  plan: PaidPlanId,
  interval: BillingInterval,
): string | undefined {
  if (plan === "starter") {
    return interval === "yearly"
      ? process.env.RAZORPAY_PLAN_ID_STARTER_YEARLY
      : process.env.RAZORPAY_PLAN_ID_STARTER_MONTHLY;
  }
  return interval === "yearly"
    ? process.env.RAZORPAY_PLAN_ID_PRO_YEARLY
    : process.env.RAZORPAY_PLAN_ID_PRO_MONTHLY;
}

export async function POST(req: Request) {
  if (!BILLING_ENABLED) {
    return Response.json({ error: "Subscriptions are currently paused. CreatorKit is free." }, { status: 410 });
  }
  try {
    const body = await readJson(req);
    const userId = await requireUser();
    await rateLimit(`billing:subscribe:${userId}`, 10, 15);

    const plan = body.plan;
    if (plan !== "starter" && plan !== "pro") {
      throw new ApiError("Please select a valid paid plan (starter or pro).", 400);
    }

    const interval: BillingInterval =
      body.interval === "yearly" ? "yearly" : "monthly";

    if (!razorpayConfigured()) {
      throw new ApiError(
        "Billing is not yet active on this deployment. Razorpay credentials are required.",
        503,
      );
    }

    const planId = resolveRazorpayPlanId(plan, interval);
    if (!planId) {
      throw new ApiError(
        "Selected Razorpay plan ID is not configured on the server.",
        503,
      );
    }

    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, userId))
      .limit(1);
    if (!profile || profile.isDemo) {
      throw new ApiError(
        "Create a personal account before subscribing to a paid plan.",
        400,
      );
    }
    if (profile.status === "suspended") {
      throw new ApiError(
        "Your account is suspended. Please contact support.",
        403,
      );
    }

    const response = await fetch("https://api.razorpay.com/v1/subscriptions", {
      method: "POST",
      headers: {
        Authorization: razorpayAuthHeader(),
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        plan_id: planId,
        total_count: interval === "yearly" ? 10 : 120,
        quantity: 1,
        customer_notify: 1,
        notes: {
          creatorkit_user_id: userId,
          creatorkit_plan: plan,
          interval,
        },
      }),
    });

    if (!response.ok) {
      console.error(
        "[CreatorKit Razorpay] create subscription failed:",
        response.status,
      );
      throw new ApiError(
        "Could not start subscription checkout. Please try again.",
        502,
      );
    }

    const sub = (await response.json()) as { id: string; status: string };

    // Do not clobber an existing active paid subscription if the user abandons checkout;
    // the verified Razorpay webhook updates plan, planStatus, and razorpaySubscriptionId
    // once the new subscription actually activates.
    if (!isPlanActive(profile.plan, profile.planStatus)) {
      await db
        .update(profiles)
        .set({
          razorpaySubscriptionId: sub.id,
          planStatus: sub.status || "created",
        })
        .where(eq(profiles.id, userId));
    }

    // Only public key identifier and subscription ID are returned to the client.
    // Plan activation happens exclusively via the verified Razorpay webhook.
    return Response.json({
      keyId: process.env.RAZORPAY_KEY_ID,
      subscriptionId: sub.id,
      plan,
      interval,
      email: profile.email,
      name: profile.name,
    });
  } catch (e) {
    return fail(e);
  }
}
