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
import { buildEvents, eventsFields } from "./events";
import { buildHealth, healthFields } from "./health";
import { buildObservability } from "./observability";
import { buildOverLimit, overLimitFields } from "./over-limit";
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
    ...eventsFields,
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
  ...buildEvents(parsed, ctx),
  observability: buildObservability(parsed),
};

// Throws an aggregated ConfigError if any slice reported a problem; the
// entrypoint (run.ts) logs it and exits before the worker boots.
assertNoConfigIssues(ctx);

/** Parsed and validated worker runtime configuration. */
export const env = config;
