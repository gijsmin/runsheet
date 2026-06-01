import { BillingLimitUsageError } from "@runsheet/billing/over-limit";
import { ApiError } from "@/core/errors/api-error";
import type { LimitViolation, ResourceKey } from "./limit-usage";

type PlanLimitExceededInput = {
  resource: ResourceKey;
  current: number;
  limit: number;
  violations?: LimitViolation[];
};

type PlanLimitCheckResult =
  | { ok: true }
  | ({ ok: false } & PlanLimitExceededInput);

/** Creates the canonical client-readable plan-limit error. */
export const createPlanLimitExceededError = (
  input: PlanLimitExceededInput,
): ApiError =>
  new ApiError("PLAN_LIMIT_EXCEEDED", "Plan limit reached", {
    exposeDetails: true,
    details: {
      resource: input.resource,
      current: input.current,
      limit: input.limit,
      ...(input.violations ? { violations: input.violations } : {}),
    },
  });

export function assertPlanLimitAllowed(
  result: PlanLimitCheckResult,
): asserts result is { ok: true } {
  if (!result.ok) {
    throw createPlanLimitExceededError(result);
  }
}

export const rethrowBillingLimitUsageError = (err: unknown): never => {
  if (err instanceof BillingLimitUsageError) {
    throw new ApiError(err.code, err.message, { cause: err });
  }
  throw err;
};
