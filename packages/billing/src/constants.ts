export const PLANS = {
  FREE: "free",
  PRO: "pro",
  SCALE: "scale",
  ENTERPRISE: "enterprise",
} as const;

export type PlanKey = (typeof PLANS)[keyof typeof PLANS];
export type PaidPlanKey = typeof PLANS.PRO | typeof PLANS.SCALE;

export const isFreePlan = (
  planKey: string | null | undefined,
): planKey is typeof PLANS.FREE => planKey === PLANS.FREE;

export const isPaidPlanKey = (
  planKey: string | null | undefined,
): planKey is PaidPlanKey => planKey === PLANS.PRO || planKey === PLANS.SCALE;
