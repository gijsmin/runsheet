import { describe, expect, it } from "vitest";
import { calculateSavingsPercentage } from "@/modules/workspaces/billing/lib/calculate-savings-percentage";

describe("calculateSavingsPercentage", () => {
  it("returns rounded percent saved when yearly is cheaper", () => {
    // Pro: 5900/mo, 4900 yearly-per-month → 17%
    expect(calculateSavingsPercentage(5900, 4900)).toBe(17);
    // Scale: 19900/mo, 14900 yearly-per-month → 25%
    expect(calculateSavingsPercentage(19900, 14900)).toBe(25);
  });

  it("returns 0 when monthly is 0 (Free plan)", () => {
    expect(calculateSavingsPercentage(0, 0)).toBe(0);
  });

  it("returns 0 when yearly equals monthly (Enterprise)", () => {
    expect(calculateSavingsPercentage(49900, 49900)).toBe(0);
  });

  it("never returns negative numbers if yearly is somehow more expensive", () => {
    expect(calculateSavingsPercentage(4900, 5900)).toBe(0);
  });
});
