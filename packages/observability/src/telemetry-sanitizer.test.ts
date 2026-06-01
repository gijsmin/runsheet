import { describe, expect, it } from "vitest";
import { sanitizeForTelemetry } from "./telemetry-sanitizer";

describe("sanitizeForTelemetry", () => {
  it("redacts nested secrets and strips URL query strings", () => {
    expect(
      sanitizeForTelemetry({
        request: {
          url: "https://api.example.invalid/invite/token?secret=value#hash",
          headers: {
            authorization: "Bearer secret",
            "x-request-id": "req_123",
          },
        },
        extra: {
          stripeSecretKey: "sk_test_secret",
          nested: [{ rawUrl: "https://files.example.invalid/a?token=abc" }],
        },
      }),
    ).toEqual({
      request: {
        url: "https://api.example.invalid/invite/token",
        headers: {
          authorization: "[redacted]",
          "x-request-id": "req_123",
        },
      },
      extra: {
        stripeSecretKey: "[redacted]",
        nested: [{ rawUrl: "[redacted]" }],
      },
    });
  });

  it("handles circular objects", () => {
    const value: Record<string, unknown> = {};
    value.self = value;

    expect(sanitizeForTelemetry(value)).toEqual({ self: "[circular]" });
  });

  it("redacts secrets inside nested arrays of objects", () => {
    expect(
      sanitizeForTelemetry({
        users: [
          { id: 1, password: "p1" },
          { id: 2, apiKey: "k2", profile: { token: "t2" } },
        ],
      }),
    ).toEqual({
      users: [
        { id: 1, password: "[redacted]" },
        { id: 2, apiKey: "[redacted]", profile: { token: "[redacted]" } },
      ],
    });
  });

  it("caps recursion depth", () => {
    let deep: Record<string, unknown> = { value: "leaf" };
    for (let i = 0; i < 15; i++) {
      deep = { nested: deep };
    }

    let cursor: unknown = sanitizeForTelemetry(deep);
    let depth = 0;
    while (
      typeof cursor === "object" &&
      cursor !== null &&
      "nested" in cursor
    ) {
      cursor = (cursor as { nested: unknown }).nested;
      depth += 1;
    }

    expect(depth).toBe(10);
    expect(cursor).toBe("[depth-limited]");
  });

  it("caps array length with an overflow sentinel", () => {
    const items = Array.from({ length: 60 }, (_, index) => index);

    const result = sanitizeForTelemetry({ items }) as { items: unknown[] };

    expect(result.items).toHaveLength(51);
    expect(result.items[50]).toBe("[+10 more]");
    expect(result.items.slice(0, 3)).toEqual([0, 1, 2]);
  });
});
