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

  it("returns no options when nothing is configured", () => {
    expect(
      resolveObservabilityOptions({ serviceName: "api", env: {} }),
    ).toEqual({});
  });
});
