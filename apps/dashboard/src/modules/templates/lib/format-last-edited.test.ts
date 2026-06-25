import { describe, expect, it } from "vitest";
import { describeLastEdited } from "./format-last-edited";

// Local-parsed timestamps (no trailing Z) so day bucketing stays stable across
// the host timezone the test runs in.
const NOW = new Date("2026-06-25T12:00:00").getTime();

describe("describeLastEdited", () => {
  it("returns today with a time for the same calendar day", () => {
    const result = describeLastEdited("2026-06-25T09:30:00", NOW);
    expect(result.kind).toBe("today");
    if (result.kind === "today") {
      expect(result.time).toMatch(/^\d{1,2}:\d{2}$/);
    }
  });

  it("treats a future edit on the same day as today", () => {
    expect(describeLastEdited("2026-06-25T18:00:00", NOW).kind).toBe("today");
  });

  it("returns yesterday for one calendar day ago", () => {
    expect(describeLastEdited("2026-06-24T23:00:00", NOW).kind).toBe(
      "yesterday",
    );
  });

  it("returns daysAgo with a count for 2–6 days", () => {
    expect(describeLastEdited("2026-06-23T09:00:00", NOW)).toEqual({
      kind: "daysAgo",
      count: 2,
    });
    expect(describeLastEdited("2026-06-20T09:00:00", NOW)).toEqual({
      kind: "daysAgo",
      count: 5,
    });
  });

  it("returns lastWeek for 7–13 days", () => {
    expect(describeLastEdited("2026-06-18T09:00:00", NOW).kind).toBe(
      "lastWeek",
    );
    expect(describeLastEdited("2026-06-12T09:00:00", NOW).kind).toBe(
      "lastWeek",
    );
  });

  it("returns absolute for older or unparseable values", () => {
    expect(describeLastEdited("2026-05-01T09:00:00", NOW).kind).toBe(
      "absolute",
    );
    expect(describeLastEdited("not-a-date", NOW).kind).toBe("absolute");
  });
});
