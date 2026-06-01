import {
  assertNoConfigIssues,
  coreFields,
  createConfigContext,
  loadRootEnv,
  observabilityFields,
  parseEnv,
} from "@runsheet/config";
import { billingOutboxFields, buildBillingOutbox } from "./billing-outbox";
import { buildDatabase, databaseFields } from "./database";
import { buildEmailWorker, emailWorkerFields } from "./email-worker";
import { buildHealth, healthFields } from "./health";
import { buildObservability } from "./observability";
import { buildOverLimit, overLimitFields } from "./over-limit";
import { buildPubsubPush, pubsubPushFields } from "./pubsub-push";
import { buildStripe, stripeFields } from "./stripe";

loadRootEnv();

// Worker reads base env keys, with `WORKER_`-prefixed overrides taking
// precedence (e.g. WORKER_LOG_LEVEL overrides the shared LOG_LEVEL).
const parsed = parseEnv(
  {
    ...coreFields,
    ...databaseFields,
    ...healthFields,
    ...emailWorkerFields,
    ...stripeFields,
    ...billingOutboxFields,
    ...overLimitFields,
    ...pubsubPushFields,
    ...observabilityFields,
  },
  process.env,
  "WORKER_",
);

const ctx = createConfigContext(parsed.NODE_ENV);

const config = {
  NODE_ENV: parsed.NODE_ENV,
  logLevel: parsed.LOG_LEVEL,
  isProduction: ctx.isProduction,
  isDevelopment: ctx.isDevelopment,
  isTest: ctx.isTest,
  ...buildDatabase(parsed, ctx),
  ...buildHealth(parsed),
  ...buildEmailWorker(parsed, ctx),
  ...buildStripe(parsed, ctx),
  ...buildBillingOutbox(parsed, ctx, {
    stripeSecretKey: parsed.STRIPE_SECRET_KEY,
  }),
  ...buildOverLimit(parsed, ctx),
  ...buildPubsubPush(parsed),
  observability: buildObservability(parsed),
};

// Throws an aggregated ConfigError if any slice reported a problem; the
// entrypoint (run.ts) logs it and exits before the worker boots.
assertNoConfigIssues(ctx);

/** Parsed and validated worker runtime configuration. */
export const env = config;
