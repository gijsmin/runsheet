import { describe, expect, it } from "vitest";
import { resolveObservabilityOptions } from "./env-options";

describe("resolveObservabilityOptions", () => {
  it("maps minimal env values with package defaults", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "api",
        env: {
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://otel.example.invalid",
        },
      }),
    ).toMatchObject({
      openTelemetry: {
        endpoint: "https://otel.example.invalid",
        protocol: "http/protobuf",
        serviceName: "api",
      },
    });
  });

  it("maps the OpenTelemetry protocol override", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "api",
        env: {
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://otel.example.invalid",
          OTEL_EXPORTER_OTLP_PROTOCOL: "grpc",
        },
      }).openTelemetry,
    ).toMatchObject({ protocol: "grpc" });
  });

  it("maps resource attributes, sampler, and service version", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "worker",
        serviceVersion: "2026.07.02",
        env: {
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://otel.example.invalid",
          OTEL_RESOURCE_ATTRIBUTES:
            "service.namespace=runsheet,deployment.environment=prd,service.name=ignored-worker",
          OTEL_TRACES_SAMPLER: "parentbased_traceidratio",
          OTEL_TRACES_SAMPLER_ARG: "0.1",
        },
      }).openTelemetry,
    ).toMatchObject({
      serviceName: "worker",
      serviceNamespace: "runsheet",
      serviceVersion: "2026.07.02",
      resourceAttributes: {
        "deployment.environment": "prd",
      },
      tracesSampler: "parentbased_traceidratio",
      tracesSamplerArg: 0.1,
    });
  });

  it("returns no options when nothing is configured", () => {
    expect(
      resolveObservabilityOptions({ serviceName: "api", env: {} }),
    ).toEqual({});
  });
});
