import {
  collectLimitViolations,
  getWorkspaceBillingPlanState as getWorkspaceBillingPlanStateFromBilling,
  getWorkspaceLimitUsage as getWorkspaceLimitUsageFromBilling,
  type LimitViolation,
  type ResourceKey,
  recomputeOverLimit as recomputeOverLimitFromBilling,
  type WorkspaceBillingPlanState,
  type WorkspaceLimitUsage,
} from "@runsheet/billing/over-limit";
import type { Repositories } from "@runsheet/database";
import { rethrowBillingLimitUsageError } from "./errors";

export {
  collectLimitViolations,
  type LimitViolation,
  type ResourceKey,
  type WorkspaceBillingPlanState,
  type WorkspaceLimitUsage,
};

export const getWorkspaceBillingPlanState = async (
  repos: Repositories,
  workspaceId: string,
): Promise<WorkspaceBillingPlanState> => {
  try {
    return await getWorkspaceBillingPlanStateFromBilling(repos, workspaceId);
  } catch (err) {
    return rethrowBillingLimitUsageError(err);
  }
};

export const getWorkspaceLimitUsage = async (
  repos: Repositories,
  workspaceId: string,
): Promise<WorkspaceLimitUsage> => {
  try {
    return await getWorkspaceLimitUsageFromBilling(repos, workspaceId);
  } catch (err) {
    return rethrowBillingLimitUsageError(err);
  }
};

export const recomputeOverLimit = async (
  repos: Repositories,
  workspaceId: string,
): Promise<void> => {
  try {
    await recomputeOverLimitFromBilling(repos, workspaceId);
  } catch (err) {
    rethrowBillingLimitUsageError(err);
  }
};
