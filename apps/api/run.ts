// This file is intended to run the service with the observability package
// enabled before server code is loaded.
import { reportConfigError } from "@runsheet/config";
import { initObservability } from "@runsheet/observability";

// Parse config before anything else. On invalid/missing env, reportConfigError
// writes a single readable summary to stderr and exits 1 — observability's
// logger is still silent here (initObservability registers it below).
const env = await import("./src/app/config")
  .then((module) => module.env)
  .catch((error: unknown) => reportConfigError(error));

const observability = initObservability({
  service: "api",
  environment: env.NODE_ENV,
  logLevel: env.isTest ? "silent" : (env.logLevel ?? "info"),
  pretty: !env.isProduction,
  ...env.observability,
});

const { start } = await import("./src/server");

await start({ shutdownObservability: observability.shutdown });
