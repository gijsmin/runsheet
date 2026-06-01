import { describe, expect, it } from "vitest";
import {
  formatGoogleCloudLevel,
  formatGoogleCloudLogEntry,
} from "./google-cloud-logging";

describe("Google Cloud Logging formatting", () => {
  it("maps Pino levels to Cloud Logging severities", () => {
    expect(formatGoogleCloudLevel("warn", 40)).toEqual({
      severity: "WARNING",
      level: 40,
    });
    expect(formatGoogleCloudLevel("fatal", 60)).toEqual({
      severity: "CRITICAL",
      level: 60,
    });
  });

  it("adds trace, service context, and stack trace fields", () => {
    const entry = formatGoogleCloudLogEntry(
      {
        msg: "failed",
        traceId: "0123456789abcdef0123456789abcdef",
        span_id: "0123456789abcdef",
        trace_flags: "1",
        err: { stack: "Error: failed\n    at test" },
      },
      {
        projectId: "runsheet-prod",
        serviceName: "api",
        serviceVersion: "api-00001",
      },
    );

    expect(entry).toMatchObject({
      "logging.googleapis.com/trace":
        "projects/runsheet-prod/traces/0123456789abcdef0123456789abcdef",
      "logging.googleapis.com/spanId": "0123456789abcdef",
      "logging.googleapis.com/trace_sampled": true,
      serviceContext: { service: "api", version: "api-00001" },
      stack_trace: "Error: failed\n    at test",
    });
    expect(entry).not.toHaveProperty("traceId");
    expect(entry).not.toHaveProperty("span_id");
    expect(entry).not.toHaveProperty("trace_flags");
  });
});
