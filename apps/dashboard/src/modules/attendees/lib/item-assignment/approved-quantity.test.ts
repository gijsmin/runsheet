import { describe, expect, it } from "vitest";
import { planApprovedQuantityChange } from "./approved-quantity";

describe("planApprovedQuantityChange", () => {
  it("assigns the delta of new approved copies when increasing", () => {
    expect(planApprovedQuantityChange(["a", "b"], 5)).toEqual({
      kind: "assign",
      quantity: 3,
    });
  });

  it("assigns from zero when there are no current approved copies", () => {
    expect(planApprovedQuantityChange([], 2)).toEqual({
      kind: "assign",
      quantity: 2,
    });
  });

  it("revokes the oldest approved copies when decreasing", () => {
    expect(planApprovedQuantityChange(["a", "b", "c"], 1)).toEqual({
      kind: "revoke",
      ids: ["a", "b"],
    });
  });

  it("is a no-op when the target equals the current approved count", () => {
    expect(planApprovedQuantityChange(["a", "b"], 2)).toEqual({ kind: "noop" });
  });

  it("clamps a negative target to 0 and revokes every approved copy", () => {
    expect(planApprovedQuantityChange(["a", "b"], -3)).toEqual({
      kind: "revoke",
      ids: ["a", "b"],
    });
  });

  it("truncates a fractional target", () => {
    expect(planApprovedQuantityChange(["a"], 2.9)).toEqual({
      kind: "assign",
      quantity: 1,
    });
  });
});
