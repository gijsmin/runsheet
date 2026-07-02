import type { SubscriptionStatus } from "@/modules/workspaces/billing/lib/format-status-label";
import type { PlanKey } from "@/modules/workspaces/billing/lib/plan-key";

export type BillingBanner =
  | "past_due"
  | "over_limit"
  | "canceling"
  | "pending_change"
  | "free_limits_reaching";

type Input = {
  status: SubscriptionStatus;
  overLimit: boolean;
  cancelAtPeriodEnd: boolean;
  pendingPlanKey: PlanKey | null;
  freeLimitsReaching: boolean;
};

/**
 * Returns the banners visible on the billing settings page, ordered by
 * severity (most severe first). Multiple banners can stack — e.g. past-due +
 * over-limit + scheduled cancellation can all be true simultaneously.
 *
 * `free_limits_reaching` is the calm Free upgrade nudge and is suppressed
 * whenever harder signals (over_limit) are active.
 */
export const pickStatusBanners = ({
  status,
  overLimit,
  cancelAtPeriodEnd,
  pendingPlanKey,
  freeLimitsReaching,
}: Input): BillingBanner[] => {
  const banners: BillingBanner[] = [];
  if (status === "PAST_DUE") banners.push("past_due");
  if (overLimit) banners.push("over_limit");
  if (cancelAtPeriodEnd) banners.push("canceling");
  if (pendingPlanKey !== null) banners.push("pending_change");
  if (
    freeLimitsReaching &&
    status === "FREE" &&
    !overLimit &&
    !banners.includes("past_due")
  ) {
    banners.push("free_limits_reaching");
  }
  return banners;
};
