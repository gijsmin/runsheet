import { describe, expect, it } from "vitest";
import { isImmediateChange } from "./plan-change-policy";

describe("isImmediateChange", () => {
  it("applies upgrades immediately", () => {
    expect(isImmediateChange("pro", "monthly", "scale", "monthly")).toBe(true);
    expect(isImmediateChange("pro", "yearly", "scale", "monthly")).toBe(true);
  });

  it("schedules downgrades for period end", () => {
    expect(isImmediateChange("scale", "monthly", "pro", "monthly")).toBe(false);
    expect(isImmediateChange("scale", "yearly", "pro", "yearly")).toBe(false);
  });

  it("applies same-plan monthly to yearly changes immediately only", () => {
    expect(isImmediateChange("pro", "monthly", "pro", "yearly")).toBe(true);
    expect(isImmediateChange("pro", "yearly", "pro", "monthly")).toBe(false);
    expect(isImmediateChange("scale", "monthly", "scale", "monthly")).toBe(
      false,
    );
  });
});
