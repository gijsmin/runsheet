import { getPlanConfig, type PlanKey } from "@runsheet/billing";
import type { Repositories } from "@runsheet/database";
import {
  collectLimitViolations,
  getWorkspaceLimitUsage,
  type LimitViolation,
} from "./limit-usage";

export type PlanDowngradeOverrun = {
  workspaceId: string;
  targetPlanKey: PlanKey;
  violations: LimitViolation[];
};

/** Previews resources that would exceed the target plan without mutating workspace data. */
export const planDowngradeOverrun = async (
  repos: Repositories,
  workspaceId: string,
  targetPlanKey: PlanKey,
): Promise<PlanDowngradeOverrun> => {
  const usage = await getWorkspaceLimitUsage(repos, workspaceId);
  const targetPlan = getPlanConfig(targetPlanKey);
  return {
    workspaceId,
    targetPlanKey,
    violations: collectLimitViolations(usage.counts, targetPlan.limits),
  };
};
