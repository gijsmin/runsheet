import type { BillingInterval, PlanKey } from "@runsheet/billing";
import { type PaidPlanKey, PLANS } from "@runsheet/billing";
import type { Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

export const recordBillingSubscriptionStarted = (
  repos: Repositories,
  input: {
    workspaceId: string;
    planKey: PaidPlanKey;
    interval: BillingInterval;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: input.workspaceId,
    actorType: "system",
    type: "billing.subscription_started",
    summary: `Subscription started: ${formatPlan(input.planKey)}`,
    targetType: "workspace",
    targetId: input.workspaceId,
    metadata: {
      plan_key: input.planKey,
      interval: input.interval,
    },
  });

export const recordBillingSubscriptionCanceled = (
  repos: Repositories,
  input: {
    workspaceId: string;
    planKey: PaidPlanKey | typeof PLANS.FREE;
    interval: BillingInterval | null;
    cancelAtPeriodEnd?: boolean;
    effectiveAt?: Date | null;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: input.workspaceId,
    actorType: "system",
    type: "billing.subscription_canceled",
    summary: "Subscription canceled",
    targetType: "workspace",
    targetId: input.workspaceId,
    metadata: {
      plan_key: input.planKey,
      cancel_at_period_end: input.cancelAtPeriodEnd ?? true,
      effective_at: input.effectiveAt?.toISOString() ?? null,
    },
  });

export const recordBillingSubscriptionReactivated = (
  repos: Repositories,
  input: {
    workspaceId: string;
    planKey: PaidPlanKey;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: input.workspaceId,
    actorType: "system",
    type: "billing.subscription_reactivated",
    summary: "Subscription reactivated",
    targetType: "workspace",
    targetId: input.workspaceId,
    metadata: {
      plan_key: input.planKey,
    },
  });

export const recordBillingPlanChanged = (
  repos: Repositories,
  input: {
    workspaceId: string;
    fromPlanKey: PaidPlanKey | typeof PLANS.FREE;
    toPlanKey: PaidPlanKey;
    fromInterval: BillingInterval | null;
    toInterval: BillingInterval;
    effectiveAt: Date;
  },
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: input.workspaceId,
    actorType: "system",
    type: "billing.plan_changed",
    summary: `Plan changed: ${formatPlan(input.fromPlanKey)} to ${formatPlan(
      input.toPlanKey,
    )}`,
    targetType: "workspace",
    targetId: input.workspaceId,
    metadata: {
      from_plan_key: input.fromPlanKey,
      to_plan_key: input.toPlanKey,
      from_interval: input.fromInterval,
      to_interval: input.toInterval,
      effective_at: input.effectiveAt.toISOString(),
    },
  });

const formatPlan = (planKey: PlanKey): string => {
  switch (planKey) {
    case PLANS.FREE:
      return "Free";
    case PLANS.PRO:
      return "Pro";
    case PLANS.SCALE:
      return "Scale";
    case PLANS.ENTERPRISE:
      return "Enterprise";
  }
};
