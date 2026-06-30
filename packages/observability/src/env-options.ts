import type { InitObservabilityOptions } from "./init-observability";
import type { OpenTelemetryObservabilityOptions } from "./opentelemetry";
import type { SentryObservabilityOptions } from "./sentry";

export type ObservabilityEnv = {
  SENTRY_DSN?: string | undefined;
  SENTRY_RELEASE?: string | undefined;
  OTEL_EXPORTER_OTLP_ENDPOINT?: string | undefined;
  OTEL_EXPORTER_OTLP_PROTOCOL?: "http/protobuf" | "grpc" | undefined;
};

export type ResolvedObservabilityOptions = Pick<
  InitObservabilityOptions,
  "openTelemetry" | "sentry"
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

  return observability;
};

const resolveSentryOptions = (
  env: ObservabilityEnv,
): SentryObservabilityOptions | undefined => {
  if (!env.SENTRY_DSN) return undefined;

  return {
    dsn: env.SENTRY_DSN,
    ...(env.SENTRY_RELEASE ? { release: env.SENTRY_RELEASE } : {}),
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
  };
};
