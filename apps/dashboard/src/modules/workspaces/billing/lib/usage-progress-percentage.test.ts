import { describe, expect, it } from "vitest";
import { usageProgressPercentage } from "@/modules/workspaces/billing/lib/usage-progress-percentage";

describe("usageProgressPercentage", () => {
  it("returns { kind: 'unlimited' } when the limit is null", () => {
    expect(usageProgressPercentage(50, null)).toEqual({ kind: "unlimited" });
    expect(usageProgressPercentage(0, null)).toEqual({ kind: "unlimited" });
  });

  it("returns a percentage rounded to the nearest integer", () => {
    expect(usageProgressPercentage(50, 100)).toEqual({
      kind: "percentage",
      value: 50,
    });
    expect(usageProgressPercentage(33, 100)).toEqual({
      kind: "percentage",
      value: 33,
    });
    expect(usageProgressPercentage(67, 200)).toEqual({
      kind: "percentage",
      value: 34,
    });
  });

  it("clamps to 100 when usage exceeds the limit", () => {
    expect(usageProgressPercentage(150, 100)).toEqual({
      kind: "percentage",
      value: 100,
    });
  });

  it("returns 0 for a non-positive limit (defensive)", () => {
    expect(usageProgressPercentage(0, 0)).toEqual({
      kind: "percentage",
      value: 0,
    });
  });

  it("returns 0 when count is 0", () => {
    expect(usageProgressPercentage(0, 100)).toEqual({
      kind: "percentage",
      value: 0,
    });
  });
});
