import { describe, expect, it } from "vitest";
import { formatEventDate } from "./format-event-date";

describe("formatEventDate", () => {
  it("renders in the event's timezone, never the device's", () => {
    const iso = "2026-07-11T23:30:00Z";
    expect(formatEventDate(iso, "Pacific/Auckland")).toBe("Sun, Jul 12");
    expect(formatEventDate(iso, "America/Los_Angeles")).toBe("Sat, Jul 11");
  });

  it("honors custom Intl options", () => {
    expect(
      formatEventDate("2026-07-11T18:30:00Z", "Europe/Amsterdam", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }),
    ).toBe("20:30");
  });

  it("never crashes on an unsupported timezone", () => {
    expect(formatEventDate("2026-07-11T18:30:00Z", "Not/AZone")).toContain(
      "2026",
    );
  });
});
