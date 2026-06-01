import { describe, expect, it } from "vitest";
import { usageRowFlag } from "@/modules/workspaces/billing/lib/usage-row-flag";

describe("usageRowFlag", () => {
  it("returns 'none' below 80%", () => {
    expect(usageRowFlag(0, 100)).toBe("none");
    expect(usageRowFlag(50, 100)).toBe("none");
    expect(usageRowFlag(79, 100)).toBe("none");
  });

  it("returns 'near_limit' at or above 80% and below 100%", () => {
    expect(usageRowFlag(80, 100)).toBe("near_limit");
    expect(usageRowFlag(99, 100)).toBe("near_limit");
  });

  it("returns 'limit_reached' at exactly 100%", () => {
    expect(usageRowFlag(100, 100)).toBe("limit_reached");
  });

  it("returns 'over_limit' when count exceeds the limit", () => {
    expect(usageRowFlag(101, 100)).toBe("over_limit");
    expect(usageRowFlag(5000, 100)).toBe("over_limit");
  });

  it("returns 'none' when the limit is unlimited (null)", () => {
    expect(usageRowFlag(0, null)).toBe("none");
    expect(usageRowFlag(1_000_000, null)).toBe("none");
  });

  it("treats a non-positive limit defensively as 'none'", () => {
    expect(usageRowFlag(0, 0)).toBe("none");
    expect(usageRowFlag(50, 0)).toBe("over_limit");
  });
});
