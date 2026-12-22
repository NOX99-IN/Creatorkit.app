import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { paymentEvents, profiles } from "@/db/schema";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { validId } from "@/lib/server";
import type { PlanId } from "@/lib/plans";

export const dynamic = "force-dynamic";

type PaidPlanId = Exclude<PlanId, "free">;

interface RazorpayNotes {
  creatorkit_user_id?: string;
  creatorkit_plan?: string;
  interval?: string;
}

interface RazorpaySubscriptionEntity {
  id?: string;
  plan_id?: string;
  status?: string;
  customer_id?: string;
  current_end?: number;
  notes?: RazorpayNotes;
}

interface RazorpayPaymentEntity {
  id?: string;
  subscription_id?: string;
  amount?: number;
  currency?: string;
  status?: string;
  error_description?: string;
  notes?: RazorpayNotes;
}

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    subscription?: { entity?: RazorpaySubscriptionEntity };
    payment?: { entity?: RazorpayPaymentEntity };
  };
}

function resolvePaidPlan(
  razorpayPlanId?: string,
  notesPlan?: string,
): PaidPlanId | null {
  // Always prefer authoritative Razorpay plan_id over client-originated notes metadata.
  if (razorpayPlanId) {
    if (
      razorpayPlanId === process.env.RAZORPAY_PLAN_ID_STARTER_MONTHLY ||
      razorpayPlanId === process.env.RAZORPAY_PLAN_ID_STARTER_YEARLY
    ) {
      return "starter";
    }
    if (
      razorpayPlanId === process.env.RAZORPAY_PLAN_ID_PRO_MONTHLY ||
      razorpayPlanId === process.env.RAZORPAY_PLAN_ID_PRO_YEARLY
    ) {
      return "pro";
    }
    // If plan_id is present but unrecognized, do NOT blindly fall back to notes.
    return null;
  }
  if (notesPlan === "starter" || notesPlan === "pro") {
    return notesPlan;
  }
  return null;
}

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  if (!secret) {
    return Response.json(
      { error: "Webhook secret not configured." },
      { status: 503 },
    );
  }

  const rawBody = await req.text();
  if (rawBody.length > 200000) {
    return Response.json({ error: "Payload too large." }, { status: 413 });
  }
  const signature = req.headers.get("x-razorpay-signature");
  if (!verifyRazorpaySignature(rawBody, signature, secret)) {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }

  let payload: RazorpayWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new Error("Invalid payload shape");
    }
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const eventType = typeof payload.event === "string" ? payload.event : "unknown";
  const sub = payload.payload?.subscription?.entity;
  const payment = payload.payload?.payment?.entity;
  const subId = sub?.id || payment?.subscription_id || null;
  const rawUserId =
    sub?.notes?.creatorkit_user_id ||
    payment?.notes?.creatorkit_user_id ||
    null;

  // Guard against malformed UUIDs or deleted/unknown user IDs causing FK errors (500).
  let verifiedUserId: string | null = null;
  if (validId(rawUserId)) {
    const [existing] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.id, rawUserId))
      .limit(1);
    if (existing) verifiedUserId = existing.id;
  }

  const resolvedPlan = resolvePaidPlan(
    sub?.plan_id,
    sub?.notes?.creatorkit_plan || payment?.notes?.creatorkit_plan,
  );
  const interval = sub?.notes?.interval || payment?.notes?.interval || null;

  const eventId =
    req.headers.get("x-razorpay-event-id") ||
    `${eventType}:${subId || "none"}:${payment?.id || "none"}:${sub?.status || payment?.status || "none"}:${sub?.current_end || 0}`;

  const eventStatus = eventType === "payment.failed" ? "failed" : "processed";

  // Wrap idempotency insert + profile state update in one transaction so a transient
  // DB failure rolls back the event row and lets Razorpay retry cleanly.
  const outcome = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(paymentEvents)
      .values({
        eventId,
        provider: "razorpay",
        eventType,
        subscriptionId: subId,
        userId: verifiedUserId,
        status: eventStatus,
        payloadSummary: JSON.stringify({
          eventType,
          plan: resolvedPlan,
          interval,
          subStatus: sub?.status || null,
          amount: typeof payment?.amount === "number" ? payment.amount : null,
          currency: payment?.currency || null,
        }),
      })
      .onConflictDoNothing()
      .returning({ id: paymentEvents.id });

    if (!inserted) {
      return { duplicate: true };
    }

    if (verifiedUserId && subId) {
      const [current] = await tx
        .select({
          planRenewsAt: profiles.planRenewsAt,
          razorpaySubscriptionId: profiles.razorpaySubscriptionId,
        })
        .from(profiles)
        .where(eq(profiles.id, verifiedUserId))
        .limit(1);

      const renewsAt =
        typeof sub?.current_end === "number" &&
        Number.isFinite(sub.current_end) &&
        sub.current_end > 0
          ? new Date(sub.current_end * 1000).toISOString()
          : null;

      // Ignore delayed renewal webhooks from older cycles of the same subscription.
      const isOlderCycle =
        current?.razorpaySubscriptionId === subId &&
        current?.planRenewsAt &&
        renewsAt &&
        new Date(renewsAt).getTime() < new Date(current.planRenewsAt).getTime();

      if (
        eventType === "subscription.activated" ||
        eventType === "subscription.charged" ||
        eventType === "subscription.resumed" ||
        eventType === "subscription.updated"
      ) {
        if (sub && resolvedPlan && !isOlderCycle) {
          const derivedStatus =
            eventType === "subscription.updated"
              ? sub.status || "active"
              : "active";
          const downgraded =
            derivedStatus === "cancelled" ||
            derivedStatus === "completed" ||
            derivedStatus === "expired";
          await tx
            .update(profiles)
            .set({
              plan: downgraded ? "free" : resolvedPlan,
              planStatus: derivedStatus,
              planRenewsAt: renewsAt,
              razorpaySubscriptionId: subId,
              razorpayCustomerId: sub.customer_id || null,
            })
            .where(eq(profiles.id, verifiedUserId));
        } else if (sub && !resolvedPlan) {
          console.warn(
            "[CreatorKit Razorpay] unrecognized plan on webhook event:",
            eventType,
          );
        }
      } else if (
        eventType === "subscription.cancelled" ||
        eventType === "subscription.completed" ||
        eventType === "subscription.expired"
      ) {
        await tx
          .update(profiles)
          .set({
            plan: "free",
            planStatus: sub?.status || "cancelled",
            planRenewsAt: renewsAt,
          })
          .where(
            and(
              eq(profiles.id, verifiedUserId),
              eq(profiles.razorpaySubscriptionId, subId),
            ),
          );
      } else if (
        eventType === "subscription.halted" ||
        eventType === "subscription.pending" ||
        eventType === "subscription.paused"
      ) {
        await tx
          .update(profiles)
          .set({
            planStatus: sub?.status || "past_due",
          })
          .where(
            and(
              eq(profiles.id, verifiedUserId),
              eq(profiles.razorpaySubscriptionId, subId),
            ),
          );
      } else if (eventType === "payment.failed") {
        await tx
          .update(profiles)
          .set({
            planStatus: "past_due",
          })
          .where(
            and(
              eq(profiles.id, verifiedUserId),
              eq(profiles.razorpaySubscriptionId, subId),
            ),
          );
      }
    }

    return { duplicate: false };
  });

  if (outcome.duplicate) {
    return Response.json({ ok: true, duplicate: true });
  }

  return Response.json({ ok: true });
}
