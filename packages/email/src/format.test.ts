import { describe, expect, it } from "vitest";
import { formatRelativeDuration, formatRelativeFromNow } from "./format";

const now = new Date("2026-05-20T10:00:00.000Z");

describe("email date formatting", () => {
  it("formats future durations in the coarsest non-zero unit", () => {
    expect(
      formatRelativeDuration(new Date("2026-05-20T10:45:00.000Z"), "en", now),
    ).toBe("45 minutes");
    expect(
      formatRelativeDuration(new Date("2026-05-20T12:00:00.000Z"), "en", now),
    ).toBe("2 hours");
    expect(
      formatRelativeDuration(new Date("2026-05-23T10:00:00.000Z"), "en", now),
    ).toBe("3 days");
  });

  it("formats past relative timestamps using elapsed duration", () => {
    expect(
      formatRelativeFromNow(new Date("2026-05-19T10:00:00.000Z"), "en", now),
    ).toBe("1 day ago");
  });
});
