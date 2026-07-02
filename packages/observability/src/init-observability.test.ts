import { describe, expect, it, vi } from "vitest";

vi.mock("./opentelemetry", () => ({
  configureOpenTelemetry: vi.fn(() => {
    throw new Error("otel init boom");
  }),
}));

import { initObservability } from "./init-observability";

describe("initObservability resilience", () => {
  it("does not throw when telemetry subsystems fail to initialize", async () => {
    const handle = initObservability({
      service: "test",
      environment: "test",
      logLevel: "silent",
      pretty: false,
      openTelemetry: { endpoint: "https://otel.example.invalid" },
    });

    expect(handle.logger).toBeDefined();
    // shutdown never rejects even when a sink fails — callers can await it bare.
    await expect(handle.shutdown()).resolves.toBeUndefined();
  });
});
