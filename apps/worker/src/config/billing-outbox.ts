import {
  DEFAULT_LEASE_SECONDS,
  DEFAULT_MAX_ATTEMPTS,
} from "@runsheet/billing/outbox";
import {
  type ConfigContext,
  type InferFields,
  optionalBoolean,
  requireInProduction,
} from "@runsheet/config";
import { z } from "@runsheet/validation";

// Poll-interval / batch-size env vars were removed with the billing outbox
// poller. The push handler still needs max attempts and a lease window so a
// redelivered message can reclaim rows left `processing` by a crashed attempt.
export const billingOutboxFields = {
  BILLING_OUTBOX_WORKER_ENABLED: optionalBoolean,
  BILLING_OUTBOX_WORKER_INPROCESS: optionalBoolean,
  BILLING_OUTBOX_WORKER_LEASE_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_LEASE_SECONDS),
  BILLING_OUTBOX_WORKER_MAX_ATTEMPTS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_MAX_ATTEMPTS),
};

type BillingOutboxEnv = InferFields<typeof billingOutboxFields>;

/** Gates billing-config validation (Stripe required in prod for the push handler); off by default under test. The poller it once gated has been removed. */
const isBillingOutboxEnabled = (
  env: BillingOutboxEnv,
  ctx: ConfigContext,
): boolean =>
  (env.BILLING_OUTBOX_WORKER_ENABLED ?? !ctx.isTest) &&
  env.BILLING_OUTBOX_WORKER_INPROCESS !== false;

/**
 * Billing action outbox config for the push handler. Requires a Stripe secret
 * key in production when enabled (the format check itself lives in the stripe
 * slice). No poller is started — rows are processed via
 * `billing.action.requested.v1`.
 */
export function buildBillingOutbox(
  env: BillingOutboxEnv,
  ctx: ConfigContext,
  opts: { stripeSecretKey: string | undefined },
) {
  const enabled = isBillingOutboxEnabled(env, ctx);
  if (enabled) {
    requireInProduction(
      ctx,
      "STRIPE_SECRET_KEY",
      opts.stripeSecretKey,
      "STRIPE_SECRET_KEY must be set to process billing action outbox rows in production",
    );
  }
  return {
    billingOutbox: {
      enabled,
      leaseSeconds: env.BILLING_OUTBOX_WORKER_LEASE_SECONDS,
      maxAttempts: env.BILLING_OUTBOX_WORKER_MAX_ATTEMPTS,
    },
  };
}
