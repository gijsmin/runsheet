import { describe, expect, it } from "vitest";
import {
  pickLatestIso,
  shortDate,
  shortDateTime,
} from "./attendee-detail-format";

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

describe("pickLatestIso", () => {
  const EARLIER = "2026-06-11T19:27:00.000Z";
  const LATER = "2026-06-12T17:26:00.000Z";

  it("returns the candidate when it is later than the base", () => {
    expect(pickLatestIso(EARLIER, LATER)).toBe(LATER);
  });

  it("returns the base when the candidate is earlier", () => {
    expect(pickLatestIso(LATER, EARLIER)).toBe(LATER);
  });

  it("returns the base when the candidate is null/undefined", () => {
    expect(pickLatestIso(LATER, null)).toBe(LATER);
    expect(pickLatestIso(LATER, undefined)).toBe(LATER);
  });

  it("ignores an unparseable candidate", () => {
    expect(pickLatestIso(LATER, "not-a-date")).toBe(LATER);
  });
});
