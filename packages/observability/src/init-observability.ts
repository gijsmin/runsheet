import type { GoogleCloudLoggingOptions } from "./google-cloud-logging";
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
import {
  type ConfiguredSentryClient,
  closeSentry,
  configureSentry,
  type SentryObservabilityOptions,
} from "./sentry";

export interface InitObservabilityOptions {
  service: string;
  environment: "development" | "production" | "test";
  logLevel: LogLevel;
  pretty: boolean;
  serviceType?: string;
  googleCloud?: GoogleCloudLoggingOptions | undefined;
  sentry?: SentryObservabilityOptions | undefined;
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
 * Telemetry init is best-effort: a Sentry or OpenTelemetry failure is logged and
 * swallowed so a misconfigured exporter can never prevent the app from starting.
 */
export const initObservability = (
  opts: InitObservabilityOptions,
): ObservabilityHandle => {
  const root = createLogger({
    name: opts.service,
    level: opts.logLevel,
    pretty: opts.pretty,
    environment: opts.environment,
    googleCloud: opts.googleCloud,
    sentry: Boolean(opts.sentry),
  });
  setRootLogger(root);

  const serviceType = opts.serviceType ?? "node";

  let sentryClient: ConfiguredSentryClient | undefined;
  if (opts.sentry) {
    try {
      sentryClient = configureSentry({
        ...opts.sentry,
        defaultEnvironment: opts.environment,
        serviceName: opts.service,
        serviceType,
      });
    } catch (err) {
      root.error({
        err,
        msg: "Sentry initialization failed; continuing without it",
      });
    }
  }

  let openTelemetry: OpenTelemetryHandle | undefined;
  if (opts.openTelemetry) {
    try {
      openTelemetry = configureOpenTelemetry({
        ...opts.openTelemetry,
        environment: opts.environment,
        serviceName: opts.openTelemetry.serviceName ?? opts.service,
        serviceNamespace: opts.openTelemetry.serviceNamespace ?? "runsheet",
        serviceType,
        ...(sentryClient ? { sentryClient } : {}),
        sentryTracingEnabled: (opts.sentry?.tracesSampleRate ?? 0) > 0,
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
      // Flush both sinks independently so one failing (or timing out) never
      // drops the other's events. Never rejects — failures are logged here, so
      // callers can await it bare without their own try/catch.
      const results = await Promise.allSettled([
        openTelemetry?.shutdown(),
        sentryClient ? closeSentry() : undefined,
      ]);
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
