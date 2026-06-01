import { CloudPropagator } from "@google-cloud/opentelemetry-cloud-trace-propagator";
import type { TextMapPropagator } from "@opentelemetry/api";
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
  BatchSpanProcessor,
  type SpanExporter,
  type SpanProcessor,
} from "@opentelemetry/sdk-trace-base";
import {
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_NAMESPACE,
} from "@opentelemetry/semantic-conventions";
import {
  SentryAsyncLocalStorageContextManager,
  SentryPropagator,
  SentrySampler,
  SentrySpanProcessor,
} from "@sentry/opentelemetry";
import { isHealthcheckPath } from "./healthcheck-paths";
import type { ConfiguredSentryClient } from "./sentry";

export type OtelExporterProtocol = "http/protobuf" | "grpc";

export type OpenTelemetryObservabilityOptions = {
  endpoint: string;
  protocol?: OtelExporterProtocol;
  serviceName?: string;
  serviceNamespace?: string;
  metricsEnabled?: boolean;
  cloudTracePropagation?: boolean;
  timeoutMillis?: number;
  metricExportIntervalMillis?: number;
};

export type OpenTelemetryHandle = {
  shutdown: () => Promise<void>;
};

type ConfigureOpenTelemetryOptions = OpenTelemetryObservabilityOptions & {
  environment: "development" | "production" | "test";
  serviceName: string;
  serviceNamespace: string;
  serviceType: string;
  sentryClient?: ConfiguredSentryClient;
  sentryTracingEnabled: boolean;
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
    new BatchSpanProcessor(createTraceExporter(options)),
  ];

  if (options.sentryClient && options.sentryTracingEnabled) {
    spanProcessors.push(new SentrySpanProcessor());
  }

  const sdkConfig: Partial<NodeSDKConfiguration> = {
    autoDetectResources: true,
    instrumentations: [
      getNodeAutoInstrumentations({
        "@opentelemetry/instrumentation-fs": { enabled: false },
        "@opentelemetry/instrumentation-http": {
          ignoreIncomingRequestHook: (request) =>
            isHealthcheckPath(request.url),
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
    resource: resourceFromAttributes({
      [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]: options.environment,
      [ATTR_SERVICE_NAME]: options.serviceName,
      [ATTR_SERVICE_NAMESPACE]: options.serviceNamespace,
      "service.type": options.serviceType,
    }),
    spanProcessors,
    textMapPropagator: createPropagator(options),
  };

  if (options.sentryClient) {
    sdkConfig.contextManager = new SentryAsyncLocalStorageContextManager();
  }
  if (options.sentryClient && options.sentryTracingEnabled) {
    sdkConfig.sampler = new SentrySampler(options.sentryClient);
  }

  const sdk = new NodeSDK(sdkConfig);
  sdk.start();

  return {
    shutdown: () => sdk.shutdown(),
  };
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

const createPropagator = (
  options: ConfigureOpenTelemetryOptions,
): TextMapPropagator => {
  const propagators: TextMapPropagator[] = [
    new W3CTraceContextPropagator(),
    new W3CBaggagePropagator(),
  ];

  if (options.sentryClient) {
    propagators.push(new SentryPropagator());
  }
  if (options.cloudTracePropagation) {
    propagators.push(new CloudPropagator());
  }

  return new CompositePropagator({ propagators });
};
