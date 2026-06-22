import { describe, expect, it } from "vitest";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import {
  buildDraftAllocation,
  eligibleIdsForGroupAction,
  getAddableEventDates,
  getGroupActionAvailability,
  issuableIdsForGroup,
  issuedIdsForGroup,
  pendingIdsForGroup,
  planAllocationQuantityChange,
  planAllocationsSave,
} from "./attendee-detail-item-edit";
import type {
  AssignedItemAllocation,
  AssignedItemGroup,
} from "./attendee-detail-items";

type Status = "PENDING" | "APPROVED";

const a = (id: string) => ({ id, status: "APPROVED" as const });
/** Approved + issued copy (0035). */
const ai = (id: string) => ({
  id,
  status: "APPROVED" as const,
  issuedAt: "2026-06-20T10:00:00.000Z",
});
const p = (id: string) => ({ id, status: "PENDING" as const });
const date = (id: string, label: string): EventDateOption => ({ id, label });

const alloc = (
  records: ReadonlyArray<{ id: string; status: Status }>,
  eventDateId: string | null = "d1",
): AssignedItemAllocation => ({
  allocationKey: `item-1::${eventDateId ?? "no-date"}`,
  eventDateId,
  eventDateLabel: null,
  eventDateStartsAt: null,
  eventDateIsShowDay: false,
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
      { canManage: true, canApprove: false, canIssue: false },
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
      { canManage: false, canApprove: true, canIssue: false },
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
      { canManage: false, canApprove: true, canIssue: false },
    );
    expect(availability.canApprove).toBe(true);
  });

  it("has no actions when the viewer lacks both permissions", () => {
    const availability = getGroupActionAvailability(groupOf(alloc([a("a1")])), {
      canManage: false,
      canApprove: false,
      canIssue: false,
    });
    expect(availability.hasAny).toBe(false);
  });

  it("hides revoke when every approved copy is already issued (locked, 0035)", () => {
    const availability = getGroupActionAvailability(
      groupOf(alloc([ai("i1"), ai("i2")], "d1")),
      { canManage: false, canApprove: true, canIssue: false },
    );
    expect(availability.canRevoke).toBe(false);
  });

  it("exposes issue-remaining only with item.issue + an approved, not-yet-issued copy", () => {
    const group = groupOf(alloc([a("a1"), ai("a2")], "d1"));
    expect(
      getGroupActionAvailability(group, {
        canManage: false,
        canApprove: false,
        canIssue: true,
      }).canIssueRemaining,
    ).toBe(true);
    // No item.issue → hidden.
    expect(
      getGroupActionAvailability(group, {
        canManage: false,
        canApprove: false,
        canIssue: false,
      }).canIssueRemaining,
    ).toBe(false);
    // All approved copies already issued → nothing left to issue.
    expect(
      getGroupActionAvailability(groupOf(alloc([ai("a1")], "d1")), {
        canManage: false,
        canApprove: false,
        canIssue: true,
      }).canIssueRemaining,
    ).toBe(false);
  });

  it("exposes approve-&-issue with item.approve + item.issue + a pending copy", () => {
    const group = groupOf(alloc([a("a1"), p("p1")], "d1"));
    expect(
      getGroupActionAvailability(group, {
        canManage: false,
        canApprove: true,
        canIssue: true,
      }).canApproveAndIssue,
    ).toBe(true);
    // Missing either permission → hidden.
    expect(
      getGroupActionAvailability(group, {
        canManage: false,
        canApprove: true,
        canIssue: false,
      }).canApproveAndIssue,
    ).toBe(false);
    expect(
      getGroupActionAvailability(group, {
        canManage: false,
        canApprove: false,
        canIssue: true,
      }).canApproveAndIssue,
    ).toBe(false);
    // No pending copy → nothing to approve, so no combined action.
    expect(
      getGroupActionAvailability(groupOf(alloc([a("a1")], "d1")), {
        canManage: false,
        canApprove: true,
        canIssue: true,
      }).canApproveAndIssue,
    ).toBe(false);
  });
});

describe("issuableIdsForGroup / issuedIdsForGroup", () => {
  it("partitions approved copies into not-yet-issued vs issued across allocations", () => {
    const group = groupOf(
      alloc([a("a1"), ai("a2"), p("p1")], "d1"),
      alloc([ai("a3")], "d2"),
    );
    expect(issuableIdsForGroup(group)).toEqual(["a1"]);
    expect(issuedIdsForGroup(group)).toEqual(["a2", "a3"]);
  });
});

describe("pendingIdsForGroup", () => {
  it("returns the group's pending copy ids across allocations", () => {
    const group = groupOf(
      alloc([a("a1"), p("p1")], "d1"),
      alloc([p("p2")], "d2"),
    );
    expect(pendingIdsForGroup(group)).toEqual(["p1", "p2"]);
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

  it("excludes issued copies from revoke (issued copies are locked, 0035)", () => {
    const ids = eligibleIdsForGroupAction(
      groupOf(alloc([ai("issued1"), a("open1")], "d1")),
      "revoke",
    );
    expect(ids).toEqual(["open1"]);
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

  it("assigns a brand-new date allocation (zero-count draft) at qty 1", () => {
    // The expanded editor appends a zero-count draft allocation for an added
    // date; saving it should assign one copy on that date and touch nothing else.
    const draft = buildDraftAllocation("item-1", date("d3", "Show Day 3"));
    const plan = planAllocationsSave(
      groupWithItem(alloc([a("d1a")], "d1"), draft),
      new Map([
        ["item-1::d1", 1], // unchanged
        ["item-1::d3", 1], // new date, qty 1
      ]),
      perms,
    );
    expect(plan.toRemove).toEqual([]);
    expect(plan.toAssign).toHaveLength(1);
    expect(plan.toAssign[0]).toMatchObject({ eventDateId: "d3", quantity: 1 });
  });

  it("batches an added date with an existing quantity change", () => {
    const draft = buildDraftAllocation("item-1", date("d3", "Show Day 3"));
    const plan = planAllocationsSave(
      groupWithItem(alloc([a("d1a"), a("d1b"), a("d1c")], "d1"), draft),
      new Map([
        ["item-1::d1", 1], // remove 2 from d1
        ["item-1::d3", 2], // add 2 on the new date
      ]),
      perms,
    );
    expect(plan.toRemove).toHaveLength(2);
    expect(plan.toAssign).toHaveLength(1);
    expect(plan.toAssign[0]).toMatchObject({ eventDateId: "d3", quantity: 2 });
  });
});

describe("getAddableEventDates", () => {
  const d1: EventDateOption = date("d1", "Show Day 1");
  const d2: EventDateOption = date("d2", "Show Day 2");
  const d3: EventDateOption = date("d3", "Show Day 3");

  it("excludes dates already used", () => {
    const addable = getAddableEventDates([d1, d2, d3], new Set(["d1", "d3"]));
    expect(addable).toEqual([d2]);
  });

  it("returns only dates present in the item's valid dates", () => {
    // A date used elsewhere but not valid for this item is never offered.
    const addable = getAddableEventDates([d1, d2], new Set(["d9"]));
    expect(addable).toEqual([d1, d2]);
  });

  it("is empty for a non-date-specific item (no valid dates)", () => {
    expect(getAddableEventDates([], new Set())).toEqual([]);
  });

  it("is empty when every valid date is already allocated", () => {
    expect(getAddableEventDates([d1, d2], new Set(["d1", "d2"]))).toEqual([]);
  });
});

describe("buildDraftAllocation", () => {
  it("builds a zero-count allocation keyed like the grouper's", () => {
    const draft = buildDraftAllocation("item-1", date("d2", "Show Day 2"));
    expect(draft).toEqual({
      allocationKey: "item-1::d2",
      eventDateId: "d2",
      eventDateLabel: "Show Day 2",
      eventDateStartsAt: null,
      eventDateIsShowDay: false,
      count: 0,
      approvedCount: 0,
      pendingCount: 0,
      issuedCount: 0,
      issuableCount: 0,
      records: [],
    });
  });
});
