import type { PlanFeatures } from "@runsheet/billing";
import type { Repositories } from "@runsheet/database";
import { getWorkspaceBillingPlanState } from "./limit-usage";

/** Reads a boolean feature flag from the workspace's current plan. */
export const hasFeature = async (
  repos: Repositories,
  workspaceId: string,
  featureKey: keyof PlanFeatures,
): Promise<boolean> => {
  const billing = await getWorkspaceBillingPlanState(repos, workspaceId);
  return billing.plan.features[featureKey];
};
