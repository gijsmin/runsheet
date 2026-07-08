import { describe, expect, it } from "vitest";
import {
  planApprovedQuantityChange,
  planPendingReviewSplit,
} from "./approved-quantity";

describe("planPendingReviewSplit", () => {
  it("approves everything on a full grant (no remainder to decline)", () => {
    expect(planPendingReviewSplit(["a", "b", "c"], 3)).toEqual({
      approveIds: ["a", "b", "c"],
      declineIds: [],
    });
  });

  it("approves the first N (creation order) and declines the remainder", () => {
    expect(planPendingReviewSplit(["a", "b", "c", "d"], 2)).toEqual({
      approveIds: ["a", "b"],
      declineIds: ["c", "d"],
    });
  });

  it("declines everything at zero", () => {
    expect(planPendingReviewSplit(["a", "b"], 0)).toEqual({
      approveIds: [],
      declineIds: ["a", "b"],
    });
  });

  it("clamps an over-count to the pending length and a negative to zero", () => {
    expect(planPendingReviewSplit(["a", "b"], 9)).toEqual({
      approveIds: ["a", "b"],
      declineIds: [],
    });
    expect(planPendingReviewSplit(["a", "b"], -1)).toEqual({
      approveIds: [],
      declineIds: ["a", "b"],
    });
  });

  it("truncates a fractional count and handles an empty pending set", () => {
    expect(planPendingReviewSplit(["a", "b", "c"], 1.9)).toEqual({
      approveIds: ["a"],
      declineIds: ["b", "c"],
    });
    expect(planPendingReviewSplit([], 3)).toEqual({
      approveIds: [],
      declineIds: [],
    });
  });
});

describe("planApprovedQuantityChange", () => {
  it("assigns the delta of new approved copies when increasing without candidates", () => {
    expect(planApprovedQuantityChange(["a", "b"], 5)).toEqual({
      kind: "increase",
      reactivateIds: [],
      assignQuantity: 3,
    });
  });

  it("assigns from zero when there are no current approved copies", () => {
    expect(planApprovedQuantityChange([], 2)).toEqual({
      kind: "increase",
      reactivateIds: [],
      assignQuantity: 2,
    });
  });

  it("reactivates declined/revoked copies (oldest first) before assigning new ones", () => {
    // 3 approved → 5: two candidates cover the whole delta — no new rows.
    expect(
      planApprovedQuantityChange(
        ["a", "b", "c"],
        5,
        ["a", "b", "c"],
        ["d1", "d2"],
      ),
    ).toEqual({
      kind: "increase",
      reactivateIds: ["d1", "d2"],
      assignQuantity: 0,
    });
    // 1 approved → 4: one candidate + two new rows.
    expect(planApprovedQuantityChange(["a"], 4, ["a"], ["d1"])).toEqual({
      kind: "increase",
      reactivateIds: ["d1"],
      assignQuantity: 2,
    });
    // Surplus candidates: only the needed delta is reactivated.
    expect(planApprovedQuantityChange([], 1, [], ["d1", "d2", "d3"])).toEqual({
      kind: "increase",
      reactivateIds: ["d1"],
      assignQuantity: 0,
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
      kind: "increase",
      reactivateIds: [],
      assignQuantity: 1,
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
