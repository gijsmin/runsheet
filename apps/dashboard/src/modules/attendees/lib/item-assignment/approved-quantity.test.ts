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

  it("revokes only the unissued copies when given a revocable subset", () => {
    // a,b issued (locked); c,d unissued. Decreasing 4 → 3 revokes one unissued.
    expect(
      planApprovedQuantityChange(["a", "b", "c", "d"], 3, ["c", "d"]),
    ).toEqual({ kind: "revoke", ids: ["c"] });
  });

  it("never drops below the issued count (issued copies are locked, 0035)", () => {
    // 2 issued (a,b) + 1 unissued (c); target 0 clamps to the 2 issued, revoking c.
    expect(planApprovedQuantityChange(["a", "b", "c"], 0, ["c"])).toEqual({
      kind: "revoke",
      ids: ["c"],
    });
    // Target already at/below the issued floor is a no-op (nothing revocable).
    expect(planApprovedQuantityChange(["a", "b"], 0, [])).toEqual({
      kind: "noop",
    });
  });
});
