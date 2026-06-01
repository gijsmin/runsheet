import * as Sentry from "@sentry/node";
import { isHealthcheckPath } from "./healthcheck-paths";
import { sanitizeForTelemetry } from "./telemetry-sanitizer";

export type SentryObservabilityOptions = {
  dsn: string;
  environment?: string;
  release?: string;
  tracesSampleRate?: number;
  tracePropagationTargets?: Array<string | RegExp>;
};

export type ConfiguredSentryClient = NonNullable<
  ReturnType<typeof Sentry.getClient>
>;

type ConfigureSentryOptions = SentryObservabilityOptions & {
  defaultEnvironment: "development" | "production" | "test";
  serviceName: string;
  serviceType: string;
};

/** Initializes Sentry error capture and returns its configured client. */
export const configureSentry = (
  options: ConfigureSentryOptions,
): ConfiguredSentryClient | undefined => {
  const sentryOptions: Sentry.NodeOptions = {
    dsn: options.dsn,
    environment: options.environment ?? options.defaultEnvironment,
    enabled: true,
    sendDefaultPii: false,
    sendClientReports: false,
    includeServerName: false,
    skipOpenTelemetrySetup: true,
    integrations: [
      Sentry.httpIntegration({
        breadcrumbs: true,
        spans: true,
        tracePropagation: true,
        trackIncomingRequestsAsSessions: false,
        ignoreIncomingRequests: isHealthcheckPath,
        maxIncomingRequestBodySize: "none",
      }),
      Sentry.onUncaughtExceptionIntegration(),
      Sentry.onUnhandledRejectionIntegration(),
      Sentry.nativeNodeFetchIntegration(),
      Sentry.linkedErrorsIntegration(),
      Sentry.requestDataIntegration({
        include: {
          cookies: false,
          data: false,
          headers: false,
          ip: false,
          query_string: false,
          url: true,
        },
      }),
      Sentry.rewriteFramesIntegration(),
      Sentry.extraErrorDataIntegration({ depth: 3 }),
    ],
    tracePropagationTargets: options.tracePropagationTargets ?? [],
    beforeSend: (event) => sanitizeForTelemetry(event),
  };

  if (options.release) {
    sentryOptions.release = options.release;
  }
  if (options.tracesSampleRate !== undefined) {
    sentryOptions.tracesSampleRate = options.tracesSampleRate;
  }
  Sentry.init(sentryOptions);
  Sentry.setTags({
    service_name: options.serviceName,
    service_type: options.serviceType,
  });

  return Sentry.getClient();
};

/** Flushes pending Sentry events before process shutdown. */
export const closeSentry = (timeoutMs = 2_000): Promise<boolean> =>
  Sentry.close(timeoutMs);
