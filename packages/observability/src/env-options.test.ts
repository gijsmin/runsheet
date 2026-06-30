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
        },
      }),
    ).toMatchObject({
      sentry: {
        dsn: "https://public@example.invalid/1",
      },
      openTelemetry: {
        endpoint: "https://otel.example.invalid",
        protocol: "http/protobuf",
        serviceName: "api",
      },
    });
  });

  it("sets the Sentry release from SENTRY_RELEASE", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "api",
        env: {
          SENTRY_DSN: "https://public@example.invalid/1",
          SENTRY_RELEASE: "a1b2c3d",
        },
      }).sentry,
    ).toMatchObject({ release: "a1b2c3d" });
  });

  it("omits the Sentry release when SENTRY_RELEASE is unset", () => {
    expect(
      resolveObservabilityOptions({
        serviceName: "api",
        env: {
          SENTRY_DSN: "https://public@example.invalid/1",
        },
      }).sentry,
    ).not.toHaveProperty("release");
  });

  it("returns no options when nothing is configured", () => {
    expect(
      resolveObservabilityOptions({ serviceName: "api", env: {} }),
    ).toEqual({});
  });
});
