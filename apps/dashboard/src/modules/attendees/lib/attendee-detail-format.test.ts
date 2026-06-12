import { describe, expect, it } from "vitest";
import { shortDate, shortDateTime } from "./attendee-detail-format";

// Fixed-locale (en-US) formatters used across the attendee detail surface;
// asserted in UTC so the output is timezone-stable.
describe("attendee detail formatters", () => {
  it("shortDate renders month + day", () => {
    expect(shortDate("2026-03-12T14:32:00.000Z", "UTC")).toBe("Mar 12");
  });

  it("shortDateTime renders month, day, and 24h time", () => {
    expect(shortDateTime("2026-03-12T14:32:00.000Z", "UTC")).toBe(
      "Mar 12, 14:32",
    );
  });

  it("formats in the given timezone", () => {
    // 00:30 UTC is still the previous day in New York (EDT, UTC-4): 20:30.
    expect(shortDateTime("2026-03-12T00:30:00.000Z", "America/New_York")).toBe(
      "Mar 11, 20:30",
    );
  });
});
