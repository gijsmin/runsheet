import {
  assertNoConfigIssues,
  coreFields,
  createConfigContext,
  loadRootEnv,
  observabilityFields,
  parseEnv,
} from "@runsheet/config";
import { authFields, buildAuth } from "./auth";
import {
  buildDashboard,
  DEFAULT_DASHBOARD_ORIGIN,
  dashboardFields,
} from "./dashboard";
import { buildDatabase, databaseFields } from "./database";
import { buildEmail } from "./email";
import { buildEvents, eventsFields } from "./events";
import { buildExternal, externalFields } from "./external";
import { buildGoogleOAuth, googleOAuthFields } from "./google-oauth";
import { buildObservability } from "./observability";
import { buildServer, serverFields } from "./server";
import { buildStorage, storageFields } from "./storage";
import { buildStripe, stripeFields } from "./stripe";

loadRootEnv();

// The API reads base env keys (no prefix).
const parsed = parseEnv(
  {
    ...coreFields,
    ...serverFields,
    ...databaseFields,
    ...dashboardFields,
    ...externalFields,
    ...authFields,
    ...googleOAuthFields,
    ...storageFields,
    ...stripeFields,
    ...eventsFields,
    ...observabilityFields,
  },
  process.env,
);

const ctx = createConfigContext(parsed.NODE_ENV);

// Auth and dashboard outputs feed downstream slices (OAuth state secret, the
// email producer config), so build them up front.
const auth = buildAuth(parsed, ctx);
const dashboard = buildDashboard(parsed, ctx);

const config = {
  NODE_ENV: parsed.NODE_ENV,
  // Public build version surfaced by `GET /`; `undefined` (omitted) unless CI
  // injected APP_VERSION at image build time.
  appVersion: parsed.APP_VERSION,
  logLevel: parsed.LOG_LEVEL,
  isProduction: ctx.isProduction,
  isDevelopment: ctx.isDevelopment,
  isTest: ctx.isTest,
  ...buildServer(parsed),
  ...buildDatabase(parsed, ctx),
  ...auth,
  ...dashboard,
  ...buildExternal(parsed, ctx),
  ...buildStorage(parsed, ctx),
  ...buildStripe(parsed, ctx),
  ...buildGoogleOAuth(parsed, ctx, { tokenSecret: auth.TOKEN_SECRET }),
  ...buildEvents(parsed, ctx, {
    googleCloudProject: parsed.GOOGLE_CLOUD_PROJECT,
  }),
  observability: buildObservability(parsed),
};

// Throws an aggregated ConfigError if any slice reported a problem, before the
// email producer config (which has its own parse) is built.
assertNoConfigIssues(ctx);

const email = buildEmail({
  isProduction: config.isProduction,
  dashboardOrigin: dashboard.dashboardOrigins[0] ?? DEFAULT_DASHBOARD_ORIGIN,
  tokenSecret: auth.TOKEN_SECRET,
});

/** Parsed and validated API runtime configuration. */
export const env = { ...config, email };
