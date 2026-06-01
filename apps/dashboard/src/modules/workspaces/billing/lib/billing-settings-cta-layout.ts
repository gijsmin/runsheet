import type { SubscriptionStatus } from "@/modules/workspaces/billing/lib/format-status-label";

type PlanKey = "FREE" | "PRO" | "SCALE" | "ENTERPRISE";

type CurrentPlanCardCtasInput = {
  planKey: PlanKey;
  subscriptionStatus: SubscriptionStatus;
  cancelAtPeriodEnd: boolean;
};

export const resolveCurrentPlanCardCtas = ({
  planKey,
  subscriptionStatus,
  cancelAtPeriodEnd,
}: CurrentPlanCardCtasInput) => {
  const isFree = planKey === "FREE";
  const canceling =
    planKey !== "FREE" &&
    subscriptionStatus === "ACTIVE" &&
    cancelAtPeriodEnd === true;

  return {
    showChangePlan: true,
    showManageBilling: !isFree,
    showIntervalBadge: !isFree && !canceling,
  };
};

export const resolveUsageSummaryHeaderCtas = () => ({
  showCompareAllPlans: true,
});
