import { describe, expect, it } from "vitest";
import { fromDateValue, toDateValue } from "./date-value";

describe("date-value", () => {
  it("round-trips a calendar date without timezone drift", () => {
    const parsed = fromDateValue("2026-07-14");
    expect(parsed).not.toBeNull();
    if (!parsed) throw new Error("expected date");
    // Local calendar fields, not UTC — a device in any timezone keeps the day.
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(6);
    expect(parsed.getDate()).toBe(14);
    expect(toDateValue(parsed)).toBe("2026-07-14");
  });

  it("serializes local midnight and near-midnight to the same day", () => {
    expect(toDateValue(new Date(2026, 0, 1, 0, 0))).toBe("2026-01-01");
    expect(toDateValue(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });

  it("rejects malformed, empty, and overflowing values", () => {
    expect(fromDateValue(null)).toBeNull();
    expect(fromDateValue("")).toBeNull();
    expect(fromDateValue("2026-7-4")).toBeNull();
    expect(fromDateValue("2026-13-01")).toBeNull();
    expect(fromDateValue("2026-02-31")).toBeNull();
  });
});
