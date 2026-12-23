export type PlanId = "free" | "starter" | "pro";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  priceMonthlyInr: number;
  priceYearlyInr: number;
  storageBytes: number;
  storageLabel: string;
  maxProjects: number;
  maxTemplates: number;
  canExport: boolean;
  prioritySupport: boolean;
}

const MB = 1024 * 1024;
const GB = 1024 * MB;

// Paid plans are paused while CreatorKit is free.
export const BILLING_ENABLED = false;

/**
 * Single server-side source of truth for plan limits and pricing.
 * Client UI may display these values, but enforcement MUST happen on the server.
 */
export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthlyInr: 0,
    priceYearlyInr: 0,
    storageBytes: GB,
    storageLabel: "1 GB",
    maxProjects: 5000,
    maxTemplates: 500,
    canExport: true,
    prioritySupport: false,
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthlyInr: 49,
    priceYearlyInr: 499,
    storageBytes: 250 * MB,
    storageLabel: "250 MB",
    maxProjects: 200,
    maxTemplates: 25,
    canExport: true,
    prioritySupport: false,
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthlyInr: 299,
    priceYearlyInr: 2999,
    storageBytes: 1 * GB,
    storageLabel: "1 GB",
    maxProjects: 5000,
    maxTemplates: 500,
    canExport: true,
    prioritySupport: true,
  },
};

export const PLAN_IDS: PlanId[] = ["free", "starter", "pro"];

const ACTIVE_STATUSES = new Set([
  "active",
  "authenticated",
  "trialing",
  "cancelling",
]);

export function getPlan(plan?: string | null): PlanDefinition {
  if (plan === "starter") return PLANS.starter;
  if (plan === "pro") return PLANS.pro;
  return PLANS.free;
}

export function isPlanActive(
  plan?: string | null,
  status?: string | null,
  renewsAt?: string | null,
): boolean {
  if (plan !== "starter" && plan !== "pro") return false;
  if (status && !ACTIVE_STATUSES.has(status)) return false;
  if (status === "cancelling" && renewsAt) {
    const endMs = new Date(renewsAt).getTime();
    if (Number.isFinite(endMs) && endMs <= Date.now()) return false;
  }
  return true;
}

export function effectiveLimits(
  plan?: string | null,
  status?: string | null,
  renewsAt?: string | null,
): PlanDefinition {
  if (!BILLING_ENABLED) return PLANS.free;
  return isPlanActive(plan, status, renewsAt) ? getPlan(plan) : PLANS.free;
}

export function effectiveStorageLimit(
  plan?: string | null,
  status?: string | null,
  renewsAt?: string | null,
): number {
  return effectiveLimits(plan, status, renewsAt).storageBytes;
}

export function canUseExport(
  plan?: string | null,
  status?: string | null,
  renewsAt?: string | null,
): boolean {
  return effectiveLimits(plan, status, renewsAt).canExport;
}
