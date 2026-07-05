import type { AttributeValue, TextMapPropagator } from "@opentelemetry/api";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import {
  CompositePropagator,
  W3CBaggagePropagator,
  W3CTraceContextPropagator,
} from "@opentelemetry/core";
import { OTLPMetricExporter as OTLPGrpcMetricExporter } from "@opentelemetry/exporter-metrics-otlp-grpc";
import { OTLPMetricExporter as OTLPHttpMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { OTLPTraceExporter as OTLPGrpcTraceExporter } from "@opentelemetry/exporter-trace-otlp-grpc";
import { OTLPTraceExporter as OTLPHttpTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { NodeSDK, type NodeSDKConfiguration } from "@opentelemetry/sdk-node";
import {
  AlwaysOffSampler,
  AlwaysOnSampler,
  BatchSpanProcessor,
  ParentBasedSampler,
  type Sampler,
  type SpanExporter,
  type SpanProcessor,
  TraceIdRatioBasedSampler,
} from "@opentelemetry/sdk-trace-base";
import {
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_NAMESPACE,
  ATTR_SERVICE_VERSION,
} from "@opentelemetry/semantic-conventions";
import { isHealthcheckPath } from "./healthcheck-paths";
import { SensitiveSpanAttributeScrubber } from "./span-scrubber";

export type OtelExporterProtocol = "http/protobuf" | "grpc";
export type OtelTracesSampler =
  | "always_on"
  | "always_off"
  | "traceidratio"
  | "parentbased_traceidratio";

export type OpenTelemetryObservabilityOptions = {
  endpoint: string;
  protocol?: OtelExporterProtocol;
  resourceAttributes?: Record<string, AttributeValue>;
  serviceName?: string;
  serviceNamespace?: string;
  serviceVersion?: string;
  metricsEnabled?: boolean;
  timeoutMillis?: number;
  metricExportIntervalMillis?: number;
  tracesSampler?: OtelTracesSampler;
  tracesSamplerArg?: number;
};

export type OpenTelemetryHandle = {
  shutdown: () => Promise<void>;
};

type ConfigureOpenTelemetryOptions = OpenTelemetryObservabilityOptions & {
  environment: "development" | "production" | "test";
  serviceName: string;
  serviceNamespace: string;
  serviceType: string;
};

type ExporterConfig = {
  url: string;
  timeoutMillis?: number;
};

/** Initializes OpenTelemetry tracing and optional metrics exporters. */
export const configureOpenTelemetry = (
  options: ConfigureOpenTelemetryOptions,
): OpenTelemetryHandle => {
  const spanProcessors: SpanProcessor[] = [
    // Runs first: scrub raw GraphQL query/variables before the batch exporter reads
    // the span, so query text and variable values never leave the process.
    new SensitiveSpanAttributeScrubber(),
    new BatchSpanProcessor(createTraceExporter(options)),
  ];
  const sampler = createSampler(options);

  const sdkConfig: Partial<NodeSDKConfiguration> = {
    autoDetectResources: true,
    instrumentations: [
      getNodeAutoInstrumentations({
        "@opentelemetry/instrumentation-fs": { enabled: false },
        "@opentelemetry/instrumentation-http": {
          ignoreIncomingRequestHook: (request) =>
            isHealthcheckPath(request.url),
        },
        "@opentelemetry/instrumentation-graphql": {
          // Collapse pass-through resolver spans + array-item duplicates so the
          // trace shows the operation + real resolvers, not framework noise.
          ignoreTrivialResolveSpans: true,
          mergeItems: true,
          // Never record variable/argument VALUES on spans — they carry PII and
          // secrets (login mutations, attendee data). Operation name/type are kept.
          allowValues: false,
        },
      }),
    ],
    metricReaders:
      options.metricsEnabled === false
        ? []
        : [
            new PeriodicExportingMetricReader({
              exporter: createMetricExporter(options),
              ...(options.metricExportIntervalMillis === undefined
                ? {}
                : {
                    exportIntervalMillis: options.metricExportIntervalMillis,
                  }),
            }),
          ],
    resource: resourceFromAttributes(buildResourceAttributes(options)),
    ...(sampler ? { sampler } : {}),
    spanProcessors,
    textMapPropagator: createPropagator(),
  };

  const sdk = new NodeSDK(sdkConfig);
  sdk.start();

  return {
    shutdown: () => sdk.shutdown(),
  };
};

type BuildResourceAttributesOptions = Pick<
  ConfigureOpenTelemetryOptions,
  | "environment"
  | "resourceAttributes"
  | "serviceName"
  | "serviceNamespace"
  | "serviceType"
  | "serviceVersion"
>;

export const buildResourceAttributes = (
  options: BuildResourceAttributesOptions,
): Record<string, AttributeValue> => {
  const attributes: Record<string, AttributeValue> = {
    ...options.resourceAttributes,
    [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]:
      options.resourceAttributes?.[ATTR_DEPLOYMENT_ENVIRONMENT_NAME] ??
      options.environment,
    [ATTR_SERVICE_NAME]: options.serviceName,
    [ATTR_SERVICE_NAMESPACE]: options.serviceNamespace,
    "service.type": options.serviceType,
  };
  if (options.serviceVersion) {
    attributes[ATTR_SERVICE_VERSION] = options.serviceVersion;
  }
  return attributes;
};

const createSampler = (
  options: ConfigureOpenTelemetryOptions,
): Sampler | undefined => {
  switch (options.tracesSampler) {
    case "always_on":
      return new AlwaysOnSampler();
    case "always_off":
      return new AlwaysOffSampler();
    case "traceidratio":
      return new TraceIdRatioBasedSampler(options.tracesSamplerArg ?? 1);
    case "parentbased_traceidratio":
      return new ParentBasedSampler({
        root: new TraceIdRatioBasedSampler(options.tracesSamplerArg ?? 1),
      });
    default:
      return undefined;
  }
};

const createTraceExporter = (
  options: ConfigureOpenTelemetryOptions,
): SpanExporter =>
  options.protocol === "grpc"
    ? new OTLPGrpcTraceExporter(createGrpcExporterConfig(options))
    : new OTLPHttpTraceExporter(createHttpExporterConfig(options, "traces"));

const createMetricExporter = (options: ConfigureOpenTelemetryOptions) =>
  options.protocol === "grpc"
    ? new OTLPGrpcMetricExporter(createGrpcExporterConfig(options))
    : new OTLPHttpMetricExporter(createHttpExporterConfig(options, "metrics"));

const createHttpExporterConfig = (
  options: ConfigureOpenTelemetryOptions,
  signal: "traces" | "metrics",
): ExporterConfig => {
  const config: ExporterConfig = {
    url: normalizeHttpSignalUrl(options.endpoint, signal),
  };
  if (options.timeoutMillis !== undefined) {
    config.timeoutMillis = options.timeoutMillis;
  }
  return config;
};

const createGrpcExporterConfig = (
  options: ConfigureOpenTelemetryOptions,
): ExporterConfig => {
  const config: ExporterConfig = { url: options.endpoint };
  if (options.timeoutMillis !== undefined) {
    config.timeoutMillis = options.timeoutMillis;
  }
  return config;
};

export const normalizeHttpSignalUrl = (
  endpoint: string,
  signal: "traces" | "metrics",
): string => {
  const trimmed = endpoint.replace(/\/+$/, "");
  if (/\/v1\/(traces|metrics|logs)$/.test(trimmed)) {
    return trimmed.replace(/\/v1\/(traces|metrics|logs)$/, `/v1/${signal}`);
  }
  return `${trimmed}/v1/${signal}`;
};

const createPropagator = (): TextMapPropagator =>
  new CompositePropagator({
    propagators: [new W3CTraceContextPropagator(), new W3CBaggagePropagator()],
  });
