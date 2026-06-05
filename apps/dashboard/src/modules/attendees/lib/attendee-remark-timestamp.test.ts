import { describe, expect, it } from "vitest";
import { formatRemarkTimestamp } from "./attendee-remark-timestamp";

describe("formatRemarkTimestamp", () => {
  const now = new Date("2026-06-15T15:00:00.000Z");

  it("renders same-day notes with the Today prefix", () => {
    // 14:08 UTC == 16:08 Europe/Berlin; the formatter uses the runtime zone, so
    // assert the relative prefix and the presence of a time separator instead.
    expect(formatRemarkTimestamp("2026-06-15T14:08:00.000Z", now)).toMatch(
      /^Today · \d{2}:\d{2}$/,
    );
  });

  it("renders other days with a short month/day prefix", () => {
    expect(formatRemarkTimestamp("2026-06-13T16:47:00.000Z", now)).toMatch(
      /^Jun 13 · \d{2}:\d{2}$/,
    );
  });

  it("accepts a custom today label for localization", () => {
    expect(
      formatRemarkTimestamp("2026-06-15T09:00:00.000Z", now, "Vandaag"),
    ).toMatch(/^Vandaag · \d{2}:\d{2}$/);
  });

  it("does not treat a different calendar day as today", () => {
    expect(
      formatRemarkTimestamp("2026-06-10T12:00:00.000Z", now),
    ).not.toContain("Today");
  });
});
