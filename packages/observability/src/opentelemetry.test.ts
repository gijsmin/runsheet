import { describe, expect, it } from "vitest";
import {
  buildResourceAttributes,
  normalizeHttpSignalUrl,
} from "./opentelemetry";

describe("normalizeHttpSignalUrl", () => {
  it("appends the signal path to a base endpoint", () => {
    expect(
      normalizeHttpSignalUrl("https://otel.example.invalid", "traces"),
    ).toBe("https://otel.example.invalid/v1/traces");
    expect(
      normalizeHttpSignalUrl("https://otel.example.invalid", "metrics"),
    ).toBe("https://otel.example.invalid/v1/metrics");
  });

  it("strips trailing slashes before appending", () => {
    expect(
      normalizeHttpSignalUrl("https://otel.example.invalid///", "traces"),
    ).toBe("https://otel.example.invalid/v1/traces");
  });

  it("rewrites an existing signal suffix to the requested signal", () => {
    expect(
      normalizeHttpSignalUrl(
        "https://otel.example.invalid/v1/traces",
        "metrics",
      ),
    ).toBe("https://otel.example.invalid/v1/metrics");
    expect(
      normalizeHttpSignalUrl("https://otel.example.invalid/v1/logs", "traces"),
    ).toBe("https://otel.example.invalid/v1/traces");
  });
});

describe("buildResourceAttributes", () => {
  it("keeps service name package-owned while merging safe resource attrs", () => {
    expect(
      buildResourceAttributes({
        environment: "production",
        serviceName: "api",
        serviceNamespace: "runsheet",
        serviceType: "backend",
        serviceVersion: "2026.07.02",
        resourceAttributes: {
          "deployment.environment": "prd",
          "service.name": "ignored-api",
        },
      }),
    ).toMatchObject({
      "deployment.environment": "prd",
      "service.name": "api",
      "service.namespace": "runsheet",
      "service.type": "backend",
      "service.version": "2026.07.02",
    });
  });
});
