import {
  DEFAULT_OVER_LIMIT_RECONCILIATION_BATCH_SIZE,
  DEFAULT_OVER_LIMIT_RECONCILIATION_POLL_INTERVAL_MS,
} from "@runsheet/billing/over-limit";
import {
  type ConfigContext,
  type InferFields,
  optionalBoolean,
} from "@runsheet/config";
import { z } from "@runsheet/validation";

export const overLimitFields = {
  BILLING_OVER_LIMIT_RECONCILIATION_ENABLED: optionalBoolean,
  BILLING_OVER_LIMIT_RECONCILIATION_WORKER_INPROCESS: optionalBoolean,
  BILLING_OVER_LIMIT_RECONCILIATION_WORKER_POLL_INTERVAL_MS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_OVER_LIMIT_RECONCILIATION_POLL_INTERVAL_MS),
  BILLING_OVER_LIMIT_RECONCILIATION_WORKER_BATCH_SIZE: z.coerce
    .number()
    .int()
    .positive()
    .max(1_000)
    .default(DEFAULT_OVER_LIMIT_RECONCILIATION_BATCH_SIZE),
};

type OverLimitEnv = InferFields<typeof overLimitFields>;

/** Over-limit reconciliation runs in-process unless disabled; off by default under test. */
const isOverLimitEnabled = (env: OverLimitEnv, ctx: ConfigContext): boolean =>
  (env.BILLING_OVER_LIMIT_RECONCILIATION_ENABLED ?? !ctx.isTest) &&
  env.BILLING_OVER_LIMIT_RECONCILIATION_WORKER_INPROCESS !== false;

/** Billing over-limit reconciliation loop tuning. */
export function buildOverLimit(env: OverLimitEnv, ctx: ConfigContext) {
  return {
    overLimitReconciliation: {
      enabled: isOverLimitEnabled(env, ctx),
      pollIntervalMs:
        env.BILLING_OVER_LIMIT_RECONCILIATION_WORKER_POLL_INTERVAL_MS,
      batchSize: env.BILLING_OVER_LIMIT_RECONCILIATION_WORKER_BATCH_SIZE,
    },
  };
}
