import type { InitObservabilityOptions } from "./init-observability";
import type { OpenTelemetryObservabilityOptions } from "./opentelemetry";

export type ObservabilityEnv = {
  OTEL_EXPORTER_OTLP_ENDPOINT?: string | undefined;
  OTEL_EXPORTER_OTLP_PROTOCOL?: "http/protobuf" | "grpc" | undefined;
  OTEL_RESOURCE_ATTRIBUTES?: string | undefined;
  OTEL_TRACES_SAMPLER?:
    | "always_on"
    | "always_off"
    | "traceidratio"
    | "parentbased_traceidratio"
    | undefined;
  OTEL_TRACES_SAMPLER_ARG?: string | undefined;
};

export type ResolvedObservabilityOptions = Pick<
  InitObservabilityOptions,
  "openTelemetry"
>;

type ResolveObservabilityOptionsInput = {
  env: ObservabilityEnv;
  serviceName: string;
  serviceVersion?: string | undefined;
};

/** Maps process-local env values into observability options with package defaults. */
export const resolveObservabilityOptions = ({
  env,
  serviceName,
  serviceVersion,
}: ResolveObservabilityOptionsInput): ResolvedObservabilityOptions => {
  const observability: ResolvedObservabilityOptions = {};

  const openTelemetry = resolveOpenTelemetryOptions(
    env,
    serviceName,
    serviceVersion,
  );
  if (openTelemetry) {
    observability.openTelemetry = openTelemetry;
  }

  return observability;
};

const resolveOpenTelemetryOptions = (
  env: ObservabilityEnv,
  serviceName: string,
  serviceVersion?: string,
): OpenTelemetryObservabilityOptions | undefined => {
  if (!env.OTEL_EXPORTER_OTLP_ENDPOINT) return undefined;

  const parsedResourceAttributes = parseResourceAttributes(
    env.OTEL_RESOURCE_ATTRIBUTES,
  );
  const serviceNamespace = takeAttribute(
    parsedResourceAttributes,
    "service.namespace",
  );
  delete parsedResourceAttributes["service.name"];
  const tracesSamplerArg = parseSamplerArg(env.OTEL_TRACES_SAMPLER_ARG);

  const options: OpenTelemetryObservabilityOptions = {
    endpoint: env.OTEL_EXPORTER_OTLP_ENDPOINT,
    protocol: env.OTEL_EXPORTER_OTLP_PROTOCOL ?? "http/protobuf",
    ...(Object.keys(parsedResourceAttributes).length > 0
      ? { resourceAttributes: parsedResourceAttributes }
      : {}),
    serviceName,
    ...(serviceNamespace ? { serviceNamespace } : {}),
    ...(serviceVersion ? { serviceVersion } : {}),
    ...(env.OTEL_TRACES_SAMPLER
      ? { tracesSampler: env.OTEL_TRACES_SAMPLER }
      : {}),
  };
  if (tracesSamplerArg !== undefined) {
    options.tracesSamplerArg = tracesSamplerArg;
  }
  return options;
};

const parseResourceAttributes = (
  input: string | undefined,
): Record<string, string> => {
  if (!input) return {};
  const attributes: Record<string, string> = {};
  for (const pair of input.split(",")) {
    const index = pair.indexOf("=");
    if (index <= 0) continue;
    const key = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    if (key && value) attributes[key] = value;
  }
  return attributes;
};

const takeAttribute = (
  attributes: Record<string, string>,
  key: string,
): string | undefined => {
  const value = attributes[key];
  delete attributes[key];
  return value;
};

const parseSamplerArg = (value: string | undefined): number | undefined => {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};
