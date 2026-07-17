import { describe, expect, it } from "vitest";
import type { AssignedUnit } from "../item.types";
import {
  groupAssignedUnits,
  itemGroupSummary,
  itemGroupSummaryTone,
  planIssuedChange,
  planQuantityChange,
  quantityFloor,
} from "./item-grouping";

const unit = (patch: Partial<AssignedUnit> = {}): AssignedUnit => ({
  id: "u-1",
  itemId: "item-1",
  itemName: "Drink tokens",
  itemCategory: "VOUCHER",
  itemColor: null,
  eventDateId: null,
  status: "APPROVED",
  issuedAt: null,
  createdAt: "2026-07-01T10:00:00.000Z",
  pendingOp: null,
  ...patch,
});

const only = (units: readonly AssignedUnit[]) => {
  const [group] = groupAssignedUnits(units);
  if (!group) throw new Error("expected one group");
  return group;
};

describe("groupAssignedUnits", () => {
  it("counts units, since the server has no quantity to give us", () => {
    const group = only([
      unit({ id: "u-1", issuedAt: "2026-07-01T12:00:00.000Z" }),
      unit({ id: "u-2" }),
      unit({ id: "u-3", status: "PENDING" }),
    ]);
    expect(group).toMatchObject({
      assigned: 3,
      approved: 2,
      issued: 1,
      awaitingApproval: 1,
    });
  });

  it("separates the same item on different dates", () => {
    const groups = groupAssignedUnits([
      unit({ id: "u-1", eventDateId: "d-1" }),
      unit({ id: "u-2", eventDateId: "d-2" }),
    ]);
    expect(groups).toHaveLength(2);
  });

  it("drops declined and revoked units — a decision taken is not an assignment", () => {
    expect(
      groupAssignedUnits([
        unit({ id: "u-1", status: "DECLINED" }),
        unit({ id: "u-2", status: "REVOKED" }),
      ]),
    ).toEqual([]);
  });

  it("carries declined-then-revoked units as reactivatable, invisible to counts", () => {
    const group = only([
      unit({ id: "u-live" }),
      unit({ id: "u-revoked", status: "REVOKED" }),
      unit({
        id: "u-declined",
        status: "DECLINED",
        createdAt: "2026-07-01T11:00:00.000Z",
      }),
      unit({
        id: "u-unsent-declined",
        status: "DECLINED",
        pendingOp: "assign",
      }),
    ]);
    expect(group.assigned).toBe(1);
    // Declined before revoked, and never a unit the server has not seen.
    expect(group.reactivatableIds).toEqual(["u-declined", "u-revoked"]);
  });

  it("won't offer to issue a unit the server has never heard of", () => {
    // Issuing addresses server ids, and a unit assigned offline has none yet.
    const group = only([
      unit({ id: "u-1" }),
      unit({ id: "u-local", pendingOp: "assign" }),
    ]);
    expect(group.assigned).toBe(2);
    expect(group.issuableIds).toEqual(["u-1"]);
    expect(group.unsyncedCount).toBe(1);
  });

  it("issues oldest-first and undoes newest-first, stably", () => {
    const group = only([
      unit({ id: "b", createdAt: "2026-07-01T10:00:00.000Z" }),
      unit({ id: "a", createdAt: "2026-07-01T10:00:00.000Z" }),
      unit({ id: "c", createdAt: "2026-07-01T11:00:00.000Z" }),
    ]);
    // Same timestamp falls back to the id, so a retry picks the same units.
    expect(group.issuableIds).toEqual(["a", "b", "c"]);

    const issued = only([
      unit({ id: "a", issuedAt: "2026-07-01T12:00:00.000Z" }),
      unit({
        id: "c",
        createdAt: "2026-07-01T11:00:00.000Z",
        issuedAt: "2026-07-01T12:00:00.000Z",
      }),
    ]);
    expect(issued.issuedIds).toEqual(["c", "a"]);
  });

  it("never offers an issued unit for removal", () => {
    const group = only([
      unit({ id: "u-1", issuedAt: "2026-07-01T12:00:00.000Z" }),
      unit({ id: "u-2" }),
      unit({ id: "u-pending", status: "PENDING" }),
      unit({ id: "u-local", pendingOp: "assign" }),
    ]);
    expect(group.removableUnsentIds).toEqual(["u-local"]);
    expect(group.removablePendingIds).toEqual(["u-pending"]);
    // Approved units leave via revoke, drawn oldest-first from issuableIds.
    expect(group.issuableIds).toEqual(["u-2"]);
  });
});

describe("itemGroupSummary", () => {
  it("speaks operator language, never a database status", () => {
    expect(itemGroupSummary(only([unit()]))).toBe("Not issued");
    expect(
      itemGroupSummary(only([unit({ issuedAt: "2026-07-01T12:00:00.000Z" })])),
    ).toBe("Issued");
    expect(
      itemGroupSummary(
        only([
          unit({ id: "u-1", issuedAt: "2026-07-01T12:00:00.000Z" }),
          unit({ id: "u-2", issuedAt: "2026-07-01T12:00:00.000Z" }),
          unit({ id: "u-3" }),
        ]),
      ),
    ).toBe("2 of 3 issued");
    expect(itemGroupSummary(only([unit({ status: "PENDING" })]))).toBe(
      "Awaiting approval",
    );
  });

  it("carries the state as a colour tone", () => {
    expect(itemGroupSummaryTone(only([unit({ status: "PENDING" })]))).toBe(
      "pendingApproval",
    );
    expect(
      itemGroupSummaryTone(
        only([unit({ issuedAt: "2026-07-01T12:00:00.000Z" })]),
      ),
    ).toBe("success");
    expect(itemGroupSummaryTone(only([unit()]))).toBe("neutral");
  });
});

describe("planQuantityChange", () => {
  const noApprove = { canApprove: false };
  const approver = { canApprove: true };
  const group = only([
    unit({ id: "u-1", issuedAt: "2026-07-01T12:00:00.000Z" }),
    unit({ id: "u-2" }),
    unit({ id: "u-local", pendingOp: "assign" }),
  ]);

  it("assigns the difference when going up", () => {
    expect(planQuantityChange(group, 5, noApprove)).toEqual({
      kind: "increase",
      reactivateIds: [],
      assignQuantity: 2,
    });
  });

  it("reuses declined-then-revoked units before assigning new ones", () => {
    const reusable = only([
      unit({ id: "u-live" }),
      unit({ id: "u-declined", status: "DECLINED" }),
      unit({
        id: "u-revoked",
        status: "REVOKED",
        createdAt: "2026-07-01T09:00:00.000Z",
      }),
    ]);
    expect(planQuantityChange(reusable, 4, approver)).toEqual({
      kind: "increase",
      reactivateIds: ["u-declined", "u-revoked"],
      assignQuantity: 1,
    });
    // Reactivation is an approval; without the permission it assigns fresh
    // units and leaves the decided ones alone.
    expect(planQuantityChange(reusable, 4, noApprove)).toEqual({
      kind: "increase",
      reactivateIds: [],
      assignQuantity: 3,
    });
  });

  it("drops the least-committed units first: unsent, then pending, then approved", () => {
    const mixed = only([
      unit({ id: "u-approved" }),
      unit({
        id: "u-pending",
        status: "PENDING",
        createdAt: "2026-07-01T11:00:00.000Z",
      }),
      unit({
        id: "u-local",
        pendingOp: "assign",
        createdAt: "2026-07-01T12:00:00.000Z",
      }),
    ]);
    expect(planQuantityChange(mixed, 2, approver)).toEqual({
      kind: "decrease",
      unsentIds: ["u-local"],
      removePendingIds: [],
      revokeIds: [],
    });
    expect(planQuantityChange(mixed, 0, approver)).toEqual({
      kind: "decrease",
      unsentIds: ["u-local"],
      removePendingIds: ["u-pending"],
      revokeIds: ["u-approved"],
    });
  });

  it("revokes approved units oldest-first — the server's reduction rule", () => {
    const approvedPair = only([
      unit({ id: "u-old", createdAt: "2026-07-01T09:00:00.000Z" }),
      unit({ id: "u-new", createdAt: "2026-07-01T10:00:00.000Z" }),
    ]);
    expect(planQuantityChange(approvedPair, 1, approver)).toEqual({
      kind: "decrease",
      unsentIds: [],
      removePendingIds: [],
      revokeIds: ["u-old"],
    });
  });

  it("holds approved units when the operator cannot approve — revoking is an approval action", () => {
    // Only the unsent placeholder is droppable; the approved unit stands.
    expect(planQuantityChange(group, 0, noApprove)).toEqual({
      kind: "decrease",
      unsentIds: ["u-local"],
      removePendingIds: [],
      revokeIds: [],
    });
    expect(quantityFloor(group, false)).toBe(2);
  });

  it("clamps at the issued count — an issued item is already on a wrist", () => {
    expect(quantityFloor(group, true)).toBe(1);
    expect(planQuantityChange(group, 0, approver)).toEqual({
      kind: "decrease",
      unsentIds: ["u-local"],
      removePendingIds: [],
      revokeIds: ["u-2"],
    });
    expect(planQuantityChange(group, -4, approver)).toEqual({
      kind: "decrease",
      unsentIds: ["u-local"],
      removePendingIds: [],
      revokeIds: ["u-2"],
    });
  });

  it("does nothing when nothing changed", () => {
    expect(planQuantityChange(group, 3, noApprove)).toEqual({
      kind: "noop",
    });
  });
});

describe("planIssuedChange", () => {
  // Three approved units, the newest of them already issued.
  const group = () =>
    only([
      unit({ id: "u-1", createdAt: "2026-07-01T10:00:00.000Z" }),
      unit({ id: "u-2", createdAt: "2026-07-01T11:00:00.000Z" }),
      unit({
        id: "u-3",
        createdAt: "2026-07-01T12:00:00.000Z",
        issuedAt: "2026-07-01T13:00:00.000Z",
      }),
    ]);

  it("issues the next issuable units when the count goes up", () => {
    expect(planIssuedChange(group(), 3)).toEqual({
      type: "ITEM_ISSUE",
      unitIds: ["u-1", "u-2"],
      announcement: "Issued 3 of 3 Drink tokens",
    });
  });

  it("undoes only as many issues as the count drops", () => {
    expect(planIssuedChange(group(), 0)).toEqual({
      type: "ITEM_UNDO_ISSUE",
      unitIds: ["u-3"],
      announcement: "Issued 0 of 3 Drink tokens",
    });
  });

  it("plans nothing when the count is already right", () => {
    expect(planIssuedChange(group(), 1)).toBeNull();
  });

  it("never issues more units than are issuable", () => {
    const plan = planIssuedChange(group(), 99);
    expect(plan?.unitIds).toEqual(["u-1", "u-2"]);
  });
});
