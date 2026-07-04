import {
  createLogger,
  type Logger,
  type LogLevel,
  setRootLogger,
} from "./logger";
import {
  configureOpenTelemetry,
  type OpenTelemetryHandle,
  type OpenTelemetryObservabilityOptions,
} from "./opentelemetry";

export interface InitObservabilityOptions {
  service: string;
  environment: "development" | "production" | "test";
  logLevel: LogLevel;
  pretty: boolean;
  serviceType?: string;
  openTelemetry?: OpenTelemetryObservabilityOptions | undefined;
}

export interface ObservabilityHandle {
  logger: Logger;
  shutdown: () => Promise<void>;
}

/**
 * Bootstrap observability for an app: builds a configured root logger, registers
 * it as the package-level root (so the contextual `logger` Proxy resolves to it),
 * and returns the handle. Call once during app bootstrap.
 *
 * Telemetry init is best-effort: OpenTelemetry failures are logged and swallowed
 * so a misconfigured exporter can never prevent the app from starting.
 */
/**
 * Global-symbol key so the handle is shared across separately-bundled entrypoints
 * (the `--import` telemetry preload and the app bundle) in the same process. Init
 * is idempotent: the first caller wins (the preload, which registers OpenTelemetry
 * before app modules like Fastify/http/pg load), later callers reuse the handle.
 */
const OBSERVABILITY_HANDLE = Symbol.for("runsheet.observability.handle");

const globalStore = globalThis as typeof globalThis & {
  [OBSERVABILITY_HANDLE]?: ObservabilityHandle;
};

export const initObservability = (
  opts: InitObservabilityOptions,
): ObservabilityHandle => {
  const existing = globalStore[OBSERVABILITY_HANDLE];
  if (existing) {
    // The app bundle (dist/run.js) imports its OWN copy of this module — a separate
    // esbuild bundle from the `--import` preload (dist/instrument.js). The handle is
    // shared via the global symbol, but `setRootLogger`'s state is per-module, so this
    // bundle's `logger` proxy would still resolve to the SILENT fallback. Re-register
    // the already-built root logger here so app logs actually reach stdout.
    setRootLogger(existing.logger);
    return existing;
  }

  const root = createLogger({
    name: opts.service,
    level: opts.logLevel,
    pretty: opts.pretty,
    environment: opts.environment,
  });
  setRootLogger(root);

  const serviceType = opts.serviceType ?? "node";

  let openTelemetry: OpenTelemetryHandle | undefined;
  if (opts.openTelemetry) {
    try {
      openTelemetry = configureOpenTelemetry({
        ...opts.openTelemetry,
        environment: opts.environment,
        serviceName: opts.openTelemetry.serviceName ?? opts.service,
        serviceNamespace: opts.openTelemetry.serviceNamespace ?? "runsheet",
        serviceType,
      });
    } catch (err) {
      root.error({
        err,
        msg: "OpenTelemetry initialization failed; continuing without it",
      });
    }
  }

  const handle: ObservabilityHandle = {
    logger: root,
    shutdown: async () => {
      // Never rejects — failures are logged here, so callers can await it bare
      // without their own try/catch.
      const results = await Promise.allSettled([openTelemetry?.shutdown()]);
      for (const result of results) {
        if (result.status === "rejected") {
          root.error({
            err: result.reason,
            msg: "Observability shutdown failed",
          });
        }
      }
    },
  };

  globalStore[OBSERVABILITY_HANDLE] = handle;
  return handle;
};
