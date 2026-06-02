import type { BillingInterval } from "@runsheet/billing";
import type { PaidPlanKey } from "../../webhook/stripe-objects";

const PLAN_RANK: Record<PaidPlanKey, number> = {
  pro: 1,
  scale: 2,
};

export const isImmediateChange = (
  currentPlanKey: PaidPlanKey,
  currentInterval: string | null,
  targetPlanKey: PaidPlanKey,
  targetInterval: BillingInterval,
): boolean => {
  if (PLAN_RANK[targetPlanKey] > PLAN_RANK[currentPlanKey]) return true;
  if (PLAN_RANK[targetPlanKey] < PLAN_RANK[currentPlanKey]) return false;
  return currentInterval === "monthly" && targetInterval === "yearly";
};
