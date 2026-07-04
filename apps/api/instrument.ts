// OpenTelemetry preload. Loaded via `node --import ./dist/instrument.js dist/run.js`
// so the SDK + auto-instrumentations (http, Fastify, …) are registered BEFORE the app
// bundle imports those modules — require-in-the-middle only patches modules loaded
// after registration, so an in-app init (run.ts) is too late for Fastify.
//
// initObservability is idempotent (global-symbol handle), so run.ts's own call reuses
// what this sets up. In dev (`tsx watch run.ts`, no preload) run.ts still self-inits.
import { reportConfigError } from "@runsheet/config";
import { initObservability } from "@runsheet/observability";

const env = await import("./src/app/config")
  .then((module) => module.env)
  .catch((error: unknown) => reportConfigError(error));

initObservability({
  service: "api",
  environment: env.NODE_ENV,
  logLevel: env.isTest ? "silent" : (env.logLevel ?? "info"),
  pretty: !env.isProduction,
  ...env.observability,
});
