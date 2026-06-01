import { describe, expect, it } from "vitest";
import { resolveObservabilityOptions } from "./env-options";

describe("resolveObservabilityOptions", () => {
  it("maps minimal env values with package defaults", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "api",
        env: {
          SENTRY_DSN: "https://public@example.invalid/1",
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://otel.example.invalid",
          K_SERVICE: "runsheet-api",
          K_REVISION: "runsheet-api-00001",
          GOOGLE_CLOUD_PROJECT: "runsheet-prod",
        },
      }),
    ).toMatchObject({
      sentry: {
        dsn: "https://public@example.invalid/1",
        release: "runsheet-api-00001",
      },
      openTelemetry: {
        endpoint: "https://otel.example.invalid",
        protocol: "http/protobuf",
        serviceName: "api",
        cloudTracePropagation: true,
      },
      googleCloud: {
        serviceName: "runsheet-api",
        serviceVersion: "runsheet-api-00001",
        projectId: "runsheet-prod",
      },
    });
  });

  it("prefers SENTRY_RELEASE over the Cloud Run revision", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "api",
        env: {
          SENTRY_DSN: "https://public@example.invalid/1",
          SENTRY_RELEASE: "a1b2c3d",
          K_REVISION: "runsheet-api-00001",
        },
      }).sentry,
    ).toMatchObject({ release: "a1b2c3d" });
  });

  it("falls back to the Cloud Run revision when SENTRY_RELEASE is unset", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "api",
        env: {
          SENTRY_DSN: "https://public@example.invalid/1",
          K_REVISION: "runsheet-api-00001",
        },
      }).sentry,
    ).toMatchObject({ release: "runsheet-api-00001" });
  });

  it("does not add Google Cloud propagation when B3 is configured", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "worker",
        env: {
          OTEL_EXPORTER_OTLP_ENDPOINT: "https://otel.example.invalid",
          OTEL_PROPAGATORS: "tracecontext, baggage, B3Multi",
          K_SERVICE: "runsheet-worker",
        },
      }).openTelemetry,
    ).toMatchObject({
      cloudTracePropagation: false,
    });
  });
});
