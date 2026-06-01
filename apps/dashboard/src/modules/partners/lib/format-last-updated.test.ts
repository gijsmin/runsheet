import { describe, expect, it } from "vitest";
import { describeLastUpdated } from "@/modules/partners/lib/format-last-updated";

const now = new Date("2026-05-30T12:00:00.000Z");

describe("describeLastUpdated", () => {
  it("reports just now under an hour", () => {
    expect(describeLastUpdated("2026-05-30T11:30:00.000Z", now)).toEqual({
      kind: "now",
    });
  });

  it("reports hours within the same day", () => {
    expect(describeLastUpdated("2026-05-30T07:00:00.000Z", now)).toEqual({
      kind: "hours",
      count: 5,
    });
  });

  it("reports yesterday for the prior calendar day", () => {
    expect(describeLastUpdated("2026-05-29T20:00:00.000Z", now)).toEqual({
      kind: "yesterday",
    });
  });

  it("reports day counts within a week", () => {
    expect(describeLastUpdated("2026-05-27T10:00:00.000Z", now)).toEqual({
      kind: "days",
      count: 3,
    });
  });

  it("reports an absolute month/day past a week", () => {
    expect(describeLastUpdated("2026-04-02T10:00:00.000Z", now)).toEqual({
      kind: "absolute",
      label: "Apr 2",
    });
  });
});
