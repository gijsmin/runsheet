import { buildBillingPlansPath } from "@/modules/workspaces/billing/lib/billing-route";
import type { PlanKey } from "@/modules/workspaces/billing/lib/change-plan-modal-target";

type BillingOverviewActionSource =
  | "current_plan_primary"
  | "billing_actions_change_plan"
  | "free_limits_upgrade"
  | "over_limit_upgrade"
  | "compare_plans";

export type BillingOverviewActionIntent =
  | { kind: "openChangePlan"; targetPlan: PlanKey }
  | { kind: "navigateToPricing"; href: string }
  | { kind: "contactSales" }
  | { kind: "none" };

type BillingOverviewActionInput = {
  action: BillingOverviewActionSource;
  currentPlanKey: PlanKey;
  workspaceSlug: string;
};

type PlanOptionLike = {
  key: PlanKey;
};

export type ChangePlanOptionState = {
  planKey: PlanKey;
  isCurrent: boolean;
  isSelected: boolean;
  selectable: boolean;
};

const primaryTargetByCurrentPlan: Record<PlanKey, PlanKey | null> = {
  FREE: "PRO",
  PRO: "SCALE",
  SCALE: "PRO",
  ENTERPRISE: null,
};

const overLimitTargetByCurrentPlan: Record<PlanKey, PlanKey | null> = {
  FREE: "SCALE",
  PRO: "SCALE",
  SCALE: null,
  ENTERPRISE: null,
};

export const resolveBillingOverviewAction = ({
  action,
  currentPlanKey,
  workspaceSlug,
}: BillingOverviewActionInput): BillingOverviewActionIntent => {
  if (action === "compare_plans") {
    return {
      kind: "navigateToPricing",
      href: buildBillingPlansPath(workspaceSlug),
    };
  }

  const targetPlan =
    action === "free_limits_upgrade"
      ? "PRO"
      : action === "over_limit_upgrade"
        ? overLimitTargetByCurrentPlan[currentPlanKey]
        : primaryTargetByCurrentPlan[currentPlanKey];

  if (action === "over_limit_upgrade" && currentPlanKey === "SCALE") {
    return { kind: "contactSales" };
  }

  return targetPlan ? { kind: "openChangePlan", targetPlan } : { kind: "none" };
};

export const buildChangePlanOptionStates = ({
  plans,
  currentPlanKey,
  selectedPlanKey,
}: {
  plans: readonly PlanOptionLike[];
  currentPlanKey: PlanKey;
  selectedPlanKey: PlanKey | null;
}): ChangePlanOptionState[] =>
  plans.map((plan) => {
    const isCurrent = plan.key === currentPlanKey;
    return {
      planKey: plan.key,
      isCurrent,
      isSelected: !isCurrent && plan.key === selectedPlanKey,
      selectable: !isCurrent,
    };
  });
