import type { InitObservabilityOptions } from "./init-observability";
import type { OpenTelemetryObservabilityOptions } from "./opentelemetry";

export type ObservabilityEnv = {
  OTEL_EXPORTER_OTLP_ENDPOINT?: string | undefined;
  OTEL_EXPORTER_OTLP_PROTOCOL?: "http/protobuf" | "grpc" | undefined;
};

export type ResolvedObservabilityOptions = Pick<
  InitObservabilityOptions,
  "openTelemetry"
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

  const openTelemetry = resolveOpenTelemetryOptions(env, serviceName);
  if (openTelemetry) {
    observability.openTelemetry = openTelemetry;
  }

  return observability;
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
