import { describe, expect, it } from "vitest";
import type { AssignedUnit } from "../item.types";
import {
  groupAssignedUnits,
  itemGroupSummary,
  planQuantityChange,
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
      unit({ id: "u-local", pendingOp: "assign" }),
    ]);
    expect(group.removableServerIds).toEqual(["u-2"]);
    expect(group.removableUnsentIds).toEqual(["u-local"]);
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
      "Waiting for approval",
    );
  });
});

describe("planQuantityChange", () => {
  const noReactivate = { canReactivate: false };
  const group = only([
    unit({ id: "u-1", issuedAt: "2026-07-01T12:00:00.000Z" }),
    unit({ id: "u-2" }),
    unit({ id: "u-local", pendingOp: "assign" }),
  ]);

  it("assigns the difference when going up", () => {
    expect(planQuantityChange(group, 5, noReactivate)).toEqual({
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
    expect(planQuantityChange(reusable, 4, { canReactivate: true })).toEqual({
      kind: "increase",
      reactivateIds: ["u-declined", "u-revoked"],
      assignQuantity: 1,
    });
    // Reactivation is an approval; without the permission it assigns fresh
    // units and leaves the decided ones alone.
    expect(planQuantityChange(reusable, 4, noReactivate)).toEqual({
      kind: "increase",
      reactivateIds: [],
      assignQuantity: 3,
    });
  });

  it("cancels unsent units before asking the server to remove anything", () => {
    // There is nothing on the server to remove for a unit it never received.
    expect(planQuantityChange(group, 2, noReactivate)).toEqual({
      kind: "remove",
      unsentIds: ["u-local"],
      serverIds: [],
    });
    expect(planQuantityChange(group, 1, noReactivate)).toEqual({
      kind: "remove",
      unsentIds: ["u-local"],
      serverIds: ["u-2"],
    });
  });

  it("clamps at the issued count — an issued item is already on a wrist", () => {
    expect(planQuantityChange(group, 0, noReactivate)).toEqual({
      kind: "remove",
      unsentIds: ["u-local"],
      serverIds: ["u-2"],
    });
    expect(planQuantityChange(group, -4, noReactivate)).toEqual({
      kind: "remove",
      unsentIds: ["u-local"],
      serverIds: ["u-2"],
    });
  });

  it("does nothing when nothing changed", () => {
    expect(planQuantityChange(group, 3, noReactivate)).toEqual({
      kind: "noop",
    });
  });
});
