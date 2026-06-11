import { describe, expect, it } from "vitest";
import {
  eligibleIdsForGroupAction,
  getGroupActionAvailability,
  planAllocationQuantityChange,
  planAllocationsSave,
} from "./attendee-detail-item-edit";
import type {
  AssignedItemAllocation,
  AssignedItemGroup,
} from "./attendee-detail-items";

type Status = "PENDING" | "APPROVED";

const a = (id: string) => ({ id, status: "APPROVED" as const });
const p = (id: string) => ({ id, status: "PENDING" as const });

const alloc = (
  records: ReadonlyArray<{ id: string; status: Status }>,
  eventDateId: string | null = "d1",
): AssignedItemAllocation => ({
  allocationKey: `item-1::${eventDateId ?? "no-date"}`,
  eventDateId,
  eventDateLabel: null,
  count: records.length,
  approvedCount: records.filter((r) => r.status === "APPROVED").length,
  pendingCount: records.filter((r) => r.status === "PENDING").length,
  records: records.map((r) => ({ ...r })),
});

const groupOf = (
  ...allocations: AssignedItemAllocation[]
): Pick<AssignedItemGroup, "allocations"> => ({ allocations });

describe("planAllocationQuantityChange", () => {
  it("adds only the delta, pending, when the allocation has pending copies", () => {
    const delta = planAllocationQuantityChange(
      "item-1",
      alloc([p("p1"), p("p2")]),
      4,
      {
        canApprove: true,
      },
    );
    expect(delta.kind).toBe("add");
    expect(delta.toRemove).toEqual([]);
    expect(delta.toAssign[0]).toMatchObject({
      itemId: "item-1",
      eventDateId: "d1",
      quantity: 2,
      status: "PENDING",
    });
  });

  it("adds approved copies when the allocation is fully approved and the viewer can approve", () => {
    const delta = planAllocationQuantityChange(
      "item-1",
      alloc([a("a1"), a("a2")]),
      4,
      {
        canApprove: true,
      },
    );
    expect(delta.toAssign[0]).toMatchObject({
      quantity: 2,
      status: "APPROVED",
    });
  });

  it("adds pending copies to an approved allocation when the viewer cannot approve", () => {
    const delta = planAllocationQuantityChange("item-1", alloc([a("a1")]), 3, {
      canApprove: false,
    });
    expect(delta.toAssign[0]).toMatchObject({ quantity: 2, status: "PENDING" });
  });

  it("removes only copies from THIS allocation when decreasing", () => {
    const target = alloc([a("c0"), a("c1"), a("c2")], "d1");
    const delta = planAllocationQuantityChange("item-1", target, 1, {
      canApprove: true,
    });
    expect(delta.kind).toBe("remove");
    expect(delta.toRemove).toHaveLength(2);
    const targetIds = new Set(target.records.map((r) => r.id));
    for (const removal of delta.toRemove) {
      expect(targetIds.has(removal.id)).toBe(true);
    }
    // The oldest copy is kept.
    expect(delta.toRemove.map((r) => r.id)).not.toContain("c0");
  });

  it("removes every copy in the allocation when set to zero", () => {
    const delta = planAllocationQuantityChange(
      "item-1",
      alloc([a("a1"), a("a2")]),
      0,
      {
        canApprove: true,
      },
    );
    expect(delta.toAssign).toEqual([]);
    expect(delta.toRemove.map((r) => r.id).sort()).toEqual(["a1", "a2"]);
  });

  it("is a no-op when the count is unchanged", () => {
    const delta = planAllocationQuantityChange("item-1", alloc([a("a1")]), 1, {
      canApprove: true,
    });
    expect(delta.kind).toBe("none");
    expect(delta.toAssign).toEqual([]);
    expect(delta.toRemove).toEqual([]);
  });
});

describe("getGroupActionAvailability", () => {
  it("exposes remove for manage permission, but no lifecycle actions without approve", () => {
    const availability = getGroupActionAvailability(
      groupOf(alloc([a("a1")], "d1"), alloc([a("a2")], "d2")),
      { canManage: true, canApprove: false },
    );
    expect(availability).toMatchObject({
      canRemove: true,
      canApprove: false,
      canDecline: false,
      canRevoke: false,
      hasAny: true,
    });
  });

  it("hides approve on a fully-approved group but allows decline/revoke", () => {
    const availability = getGroupActionAvailability(
      groupOf(alloc([a("a1")], "d1"), alloc([a("a2")], "d2")),
      { canManage: false, canApprove: true },
    );
    expect(availability).toMatchObject({
      canRemove: false,
      canApprove: false,
      canDecline: true,
      canRevoke: true,
      hasAny: true,
    });
  });

  it("exposes approve when any allocation has a pending copy", () => {
    const availability = getGroupActionAvailability(
      groupOf(alloc([a("a1")], "d1"), alloc([p("p1")], "d2")),
      { canManage: false, canApprove: true },
    );
    expect(availability.canApprove).toBe(true);
  });

  it("has no actions when the viewer lacks both permissions", () => {
    const availability = getGroupActionAvailability(groupOf(alloc([a("a1")])), {
      canManage: false,
      canApprove: false,
    });
    expect(availability.hasAny).toBe(false);
  });
});

describe("eligibleIdsForGroupAction", () => {
  it("flattens pending copy ids across allocations for approve", () => {
    const ids = eligibleIdsForGroupAction(
      groupOf(alloc([p("pA"), a("aA")], "d1"), alloc([p("pB")], "d2")),
      "approve",
    );
    expect(ids.sort()).toEqual(["pA", "pB"]);
  });
});

const groupWithItem = (
  ...allocations: AssignedItemAllocation[]
): Pick<AssignedItemGroup, "itemId" | "allocations"> => ({
  itemId: "item-1",
  allocations,
});

describe("planAllocationsSave", () => {
  const perms = { canApprove: true };

  it("plans only the changed allocations, leaving others untouched", () => {
    const d1 = alloc([a("d1a")], "d1");
    const d2 = alloc([a("d2a"), a("d2b")], "d2");
    const plan = planAllocationsSave(
      groupWithItem(d1, d2),
      new Map([
        ["item-1::d1", 3], // +2 on d1
        ["item-1::d2", 2], // unchanged → no work
      ]),
      perms,
    );
    expect(plan.toRemove).toEqual([]);
    expect(plan.toAssign).toHaveLength(1);
    expect(plan.toAssign[0]).toMatchObject({
      eventDateId: "d1",
      quantity: 2,
    });
  });

  it("emits no work when nothing changed or keys are absent", () => {
    const plan = planAllocationsSave(
      groupWithItem(alloc([a("d1a")], "d1"), alloc([a("d2a")], "d2")),
      new Map([["item-1::d1", 1]]), // same count; d2 absent
      perms,
    );
    expect(plan).toEqual({ toAssign: [], toRemove: [] });
  });

  it("decreasing one date never touches another date's copies", () => {
    const d1 = alloc([a("d1a"), a("d1b"), a("d1c")], "d1");
    const d2 = alloc([a("d2a"), a("d2b")], "d2");
    const plan = planAllocationsSave(
      groupWithItem(d1, d2),
      new Map([["item-1::d1", 1]]), // remove 2 from d1
      perms,
    );
    expect(plan.toRemove).toHaveLength(2);
    const d2Ids = new Set(d2.records.map((r) => r.id));
    for (const removal of plan.toRemove) {
      expect(d2Ids.has(removal.id)).toBe(false);
    }
  });

  it("removes every copy of an allocation set to zero", () => {
    const d1 = alloc([a("d1a"), a("d1b")], "d1");
    const plan = planAllocationsSave(
      groupWithItem(d1, alloc([a("d2a")], "d2")),
      new Map([["item-1::d1", 0]]),
      perms,
    );
    expect(plan.toAssign).toEqual([]);
    expect(plan.toRemove.map((r) => r.id).sort()).toEqual(["d1a", "d1b"]);
  });

  it("batches an assign on one date and a remove on another", () => {
    const plan = planAllocationsSave(
      groupWithItem(
        alloc([a("d1a")], "d1"), // → 2 (assign 1)
        alloc([a("d2a"), a("d2b"), a("d2c")], "d2"), // → 1 (remove 2)
      ),
      new Map([
        ["item-1::d1", 2],
        ["item-1::d2", 1],
      ]),
      perms,
    );
    expect(plan.toAssign).toHaveLength(1);
    expect(plan.toAssign[0]).toMatchObject({ eventDateId: "d1", quantity: 1 });
    expect(plan.toRemove).toHaveLength(2);
  });
});
