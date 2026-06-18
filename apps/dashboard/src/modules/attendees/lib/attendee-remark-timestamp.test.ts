import { describe, expect, it } from "vitest";
import { formatRemarkTimestamp } from "./attendee-remark-timestamp";

describe("formatRemarkTimestamp", () => {
  const now = new Date("2026-06-15T12:00:00.000Z");

  it("renders a same-day remark as Today with the time in the event timezone", () => {
    // 14:08 UTC == 10:08 in New York (EDT, UTC-4).
    expect(
      formatRemarkTimestamp(
        "2026-06-15T14:08:00.000Z",
        "America/New_York",
        now,
      ),
    ).toBe("Today · 10:08");
  });

  it("renders other days with a short month/day prefix in the event timezone", () => {
    expect(
      formatRemarkTimestamp(
        "2026-06-13T16:47:00.000Z",
        "America/New_York",
        now,
      ),
    ).toBe("Jun 13 · 12:47");
  });

  it("uses the event timezone (not the runtime zone) for the Today boundary", () => {
    const instant = "2026-06-15T23:00:00.000Z";
    // 23:00 UTC is still Jun 15 in New York but already Jun 16 in Tokyo.
    expect(formatRemarkTimestamp(instant, "America/New_York", now)).toBe(
      "Today · 19:00",
    );
    expect(formatRemarkTimestamp(instant, "Asia/Tokyo", now)).toBe(
      "Jun 16 · 08:00",
    );
  });

  it("accepts a custom today label for localization", () => {
    expect(
      formatRemarkTimestamp(
        "2026-06-15T09:00:00.000Z",
        "America/New_York",
        now,
        "Vandaag",
      ),
    ).toBe("Vandaag · 05:00");
  });
});
