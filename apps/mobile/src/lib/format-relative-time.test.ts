import { describe, expect, it } from "vitest";
import { formatRelativeTime } from "./format-relative-time";

const now = Date.parse("2026-07-14T12:00:00.000Z");

describe("formatRelativeTime", () => {
  it("buckets recent deltas", () => {
    expect(formatRelativeTime("2026-07-14T11:59:40.000Z", now)).toBe(
      "just now",
    );
    expect(formatRelativeTime("2026-07-14T11:55:00.000Z", now)).toBe(
      "5 min ago",
    );
    expect(formatRelativeTime("2026-07-14T09:00:00.000Z", now)).toBe("3 h ago");
    expect(formatRelativeTime("2026-07-12T12:00:00.000Z", now)).toBe("2 d ago");
  });

  it("falls back to an absolute date beyond a week", () => {
    expect(formatRelativeTime("2026-06-01T12:00:00.000Z", now)).not.toMatch(
      /ago|just now/,
    );
  });

  it("treats future and unparseable values safely", () => {
    expect(formatRelativeTime("2026-07-14T12:05:00.000Z", now)).toBe(
      "just now",
    );
    expect(formatRelativeTime("nope", now)).toBe("unknown");
  });
});
