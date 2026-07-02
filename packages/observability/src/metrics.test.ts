import { describe, expect, it } from "vitest";
import { OBSERVABILITY_ATTRIBUTES } from "./attributes";
import { counter, histogram, observableGauge } from "./metrics";

describe("metrics helpers", () => {
  it("can be called without app code importing OpenTelemetry SDKs", () => {
    expect(() => {
      counter("jobs.processed").add(1, {
        [OBSERVABILITY_ATTRIBUTES.topic]: "email",
      });
      histogram("jobs.duration").record(12, {
        [OBSERVABILITY_ATTRIBUTES.stream]: "email:send",
      });
      observableGauge("outbox.backlog", (result) => {
        result.observe(3, {
          [OBSERVABILITY_ATTRIBUTES.outboxType]: "billing",
        });
      });
    }).not.toThrow();
  });
});
