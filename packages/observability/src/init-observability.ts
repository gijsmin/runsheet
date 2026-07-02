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
export const initObservability = (
  opts: InitObservabilityOptions,
): ObservabilityHandle => {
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

  return {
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
};
