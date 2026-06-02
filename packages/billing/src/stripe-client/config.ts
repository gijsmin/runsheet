import { isPaidPlanKey, PLANS } from "../constants";
import type { BillingInterval, PlanKey } from "../plan-catalog";
import type {
  BillingStripeConfig,
  BillingStripeRequestOptions,
  BillingStripeRetrieveOptions,
} from "./types";

export const STRIPE_API_VERSION = "2026-05-27.dahlia";

// Bound a stalled Stripe call far below the billing outbox lease
// (DEFAULT_LEASE_SECONDS = 600s) so a hung request returns the row to the
// queue instead of holding it for the full lease. Worst case is roughly
// timeout * (1 + retries) plus backoff — well under the lease.
export const STRIPE_REQUEST_TIMEOUT_MS = 20_000;
export const STRIPE_MAX_NETWORK_RETRIES = 2;

export class BillingStripeConfigurationError extends Error {
  public readonly configKey: string;

  constructor(configKey: string) {
    super(`${configKey} is not configured`);
    this.name = "BillingStripeConfigurationError";
    this.configKey = configKey;
    Object.setPrototypeOf(this, BillingStripeConfigurationError.prototype);
  }
}

export const toSdkOptions = (
  options: BillingStripeRequestOptions | undefined,
): { idempotencyKey: string } | undefined =>
  options?.idempotencyKey
    ? { idempotencyKey: options.idempotencyKey }
    : undefined;

export const toRetrieveParams = (
  options: BillingStripeRetrieveOptions | undefined,
): { expand: string[] } | undefined =>
  options?.expand ? { expand: options.expand } : undefined;

export const resolveStripePriceId = (
  config: BillingStripeConfig,
  planKey: PlanKey,
  interval: BillingInterval,
): string => {
  if (!isPaidPlanKey(planKey)) {
    throw new BillingStripeConfigurationError(`STRIPE_PRICE_${planKey}`);
  }

  const priceId = config.priceIds[planKey][interval];
  if (!priceId) {
    throw new BillingStripeConfigurationError(
      planKey === PLANS.PRO
        ? interval === "monthly"
          ? "STRIPE_PRICE_PRO_MONTHLY"
          : "STRIPE_PRICE_PRO_YEARLY"
        : interval === "monthly"
          ? "STRIPE_PRICE_SCALE_MONTHLY"
          : "STRIPE_PRICE_SCALE_YEARLY",
    );
  }
  return priceId;
};

export const isBillingStripeConfigurationError = (
  err: unknown,
): err is BillingStripeConfigurationError =>
  err instanceof BillingStripeConfigurationError;
