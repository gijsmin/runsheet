import * as Sentry from "@sentry/node";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSentryLogStream } from "./sentry-log-stream";

vi.mock("@sentry/node", () => ({
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));

describe("createSentryLogStream", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("forwards error logs to Sentry with sanitized context", () => {
    const stream = createSentryLogStream({ serviceName: "api" });

    stream.write(
      JSON.stringify({
        level: 50,
        message: "failed",
        err: {
          name: "Error",
          message: "boom",
          stack: "Error: boom\n    at test",
        },
        token: "secret",
        request: {
          url: "https://api.example.invalid/invite?token=secret",
        },
      }),
    );

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    const [err, context] = vi.mocked(Sentry.captureException).mock.calls[0] as [
      Error,
      {
        contexts: { "Logger context": Record<string, string> };
        fingerprint: string[];
        level: string;
      },
    ];
    expect(err.message).toBe("boom");
    expect(context).toMatchObject({
      fingerprint: ["api", "failed"],
      level: "error",
    });
    expect(context.contexts["Logger context"].token).toBe("[redacted]");
    expect(context.contexts["Logger context"].request).toBe(
      JSON.stringify({ url: "https://api.example.invalid/invite" }),
    );
  });

  it("ignores logs below error level", () => {
    const stream = createSentryLogStream({ serviceName: "api" });

    stream.write(JSON.stringify({ level: 40, message: "warning" }));

    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(Sentry.captureMessage).not.toHaveBeenCalled();
  });
});
