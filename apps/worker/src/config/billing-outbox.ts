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
import { OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS } from "./outbox-backstop";

// The Valkey stream consumer is the primary path; the backstop poll interval
// below is the low-frequency reconciliation fallback. The consumer still needs
// max attempts and a lease window so a redelivered message can reclaim rows left
// `processing` by a crashed attempt.
export const billingOutboxFields = {
  BILLING_OUTBOX_WORKER_ENABLED: optionalBoolean,
  BILLING_OUTBOX_WORKER_INPROCESS: optionalBoolean,
  // Durability backstop: a low-frequency reconciliation poller that dispatches
  // committed `billing_action_outbox` rows a swallowed publish
  // stranded. On by default outside tests; gated by the billing outbox being
  // enabled (needs Stripe). See config/outbox-backstop.ts.
  BILLING_OUTBOX_BACKSTOP_ENABLED: optionalBoolean,
  BILLING_OUTBOX_BACKSTOP_POLL_INTERVAL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(OUTBOX_BACKSTOP_DEFAULT_POLL_INTERVAL_MS),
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

/** Gates billing-config validation (Stripe required in prod for the stream consumer) and the durability backstop poller; off by default under test. */
const isBillingOutboxEnabled = (
  env: BillingOutboxEnv,
  ctx: ConfigContext,
): boolean =>
  (env.BILLING_OUTBOX_WORKER_ENABLED ?? !ctx.isTest) &&
  env.BILLING_OUTBOX_WORKER_INPROCESS !== false;

/**
 * Billing action outbox config for the stream consumer. Requires a Stripe secret
 * key in production when enabled (the format check itself lives in the stripe
 * slice). Rows are processed via the `billing.action.requested.v1` stream handler,
 * with a low-frequency durability backstop poller (gated by
 * `BILLING_OUTBOX_BACKSTOP_ENABLED`) recovering rows a swallowed publish stranded.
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
      backstop: {
        // Requires the billing outbox (and thus Stripe) to be enabled.
        enabled:
          enabled && (env.BILLING_OUTBOX_BACKSTOP_ENABLED ?? !ctx.isTest),
        pollIntervalMs: env.BILLING_OUTBOX_BACKSTOP_POLL_INTERVAL_MS,
      },
    },
  };
}
