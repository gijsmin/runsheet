import type { BillingInterval } from "@runsheet/billing";
import { isPaidPlanKey } from "@runsheet/billing";
import { isBillingStripeConfigurationError } from "@runsheet/billing/stripe-client";
import { ApiError } from "@/core/errors/api-error";

export { isPaidPlanKey };

/** Narrows a billing interval string to the supported set, or `null`. */
export const billingIntervalOrNull = (
  interval: string | null,
): BillingInterval | null =>
  interval === "monthly" || interval === "yearly" ? interval : null;

/**
 * Narrows a billing interval string to the supported set; throws on a missing
 * or unexpected value (used in paid-state code paths where the interval must
 * be present).
 */
export const requireBillingInterval = (
  interval: string | null,
): BillingInterval => {
  if (interval === "monthly" || interval === "yearly") return interval;
  throw new ApiError(
    "INTERNAL_SERVER_ERROR",
    "Paid subscription billing interval is missing",
  );
};

/**
 * Returns a non-PII string describing why a Stripe call failed. Avoids
 * leaking IDs or raw provider messages into logs.
 */
export const safeStripeFailureReason = (err: unknown): string => {
  if (isBillingStripeConfigurationError(err)) return err.name;
  if (err instanceof Error && err.name) return err.name;
  return "Error";
};
