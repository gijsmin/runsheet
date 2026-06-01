import type { GoogleCloudLoggingOptions } from "./google-cloud-logging";
import type { InitObservabilityOptions } from "./init-observability";
import type { OpenTelemetryObservabilityOptions } from "./opentelemetry";
import type { SentryObservabilityOptions } from "./sentry";

export type ObservabilityEnv = {
  SENTRY_DSN?: string | undefined;
  SENTRY_RELEASE?: string | undefined;
  OTEL_EXPORTER_OTLP_ENDPOINT?: string | undefined;
  OTEL_EXPORTER_OTLP_PROTOCOL?: "http/protobuf" | "grpc" | undefined;
  OTEL_PROPAGATORS?: string | undefined;
  GOOGLE_CLOUD_PROJECT?: string | undefined;
  K_SERVICE?: string | undefined;
  K_REVISION?: string | undefined;
};

export type ResolvedObservabilityOptions = Pick<
  InitObservabilityOptions,
  "googleCloud" | "openTelemetry" | "sentry"
>;

type ResolveObservabilityOptionsInput = {
  env: ObservabilityEnv;
  serviceName: string;
};

/** Maps process-local env values into observability options with package defaults. */
export const resolveObservabilityOptions = ({
  env,
  serviceName,
}: ResolveObservabilityOptionsInput): ResolvedObservabilityOptions => {
  const observability: ResolvedObservabilityOptions = {};

  const sentry = resolveSentryOptions(env);
  if (sentry) {
    observability.sentry = sentry;
  }

  const openTelemetry = resolveOpenTelemetryOptions(env, serviceName);
  if (openTelemetry) {
    observability.openTelemetry = openTelemetry;
  }

  const googleCloud = resolveGoogleCloudOptions(env);
  if (googleCloud) {
    observability.googleCloud = googleCloud;
  }

  return observability;
};

const resolveSentryOptions = (
  env: ObservabilityEnv,
): SentryObservabilityOptions | undefined => {
  if (!env.SENTRY_DSN) return undefined;

  // Prefer an explicit build-time release (uploaded with source maps) over the
  // Cloud Run revision, which is only assigned at deploy time.
  const release = env.SENTRY_RELEASE ?? env.K_REVISION;
  return {
    dsn: env.SENTRY_DSN,
    ...(release ? { release } : {}),
  };
};

const resolveOpenTelemetryOptions = (
  env: ObservabilityEnv,
  serviceName: string,
): OpenTelemetryObservabilityOptions | undefined => {
  if (!env.OTEL_EXPORTER_OTLP_ENDPOINT) return undefined;

  return {
    endpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
    protocol: env.OTEL_EXPORTER_OTLP_PROTOCOL ?? "http/protobuf",
    serviceName,
    cloudTracePropagation:
      Boolean(env.K_SERVICE) && !hasB3Propagator(env.OTEL_PROPAGATORS),
  };
};

const resolveGoogleCloudOptions = (
  env: ObservabilityEnv,
): GoogleCloudLoggingOptions | undefined => {
  if (!env.K_SERVICE) return undefined;

  return {
    serviceName: env.K_SERVICE,
    ...(env.GOOGLE_CLOUD_PROJECT
      ? { projectId: env.GOOGLE_CLOUD_PROJECT }
      : {}),
    ...(env.K_REVISION ? { serviceVersion: env.K_REVISION } : {}),
  };
};

const hasB3Propagator = (value: string | undefined): boolean =>
  value
    ?.split(",")
    .some((token) => token.trim().toLowerCase().startsWith("b3")) ?? false;
