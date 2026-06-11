import { describe, expect, it } from "vitest";
import {
  eligibleIdsForGroupAction,
  getGroupActionAvailability,
  planGroupQuantityChange,
} from "./attendee-detail-item-edit";
import type { AssignedItem } from "./attendee-detail-items";

type Status = "PENDING" | "APPROVED";

/** Minimal grouped row — only the fields the edit helpers read. */
const group = (
  records: ReadonlyArray<{ id: string; status: Status }>,
  over: Partial<Pick<AssignedItem, "itemId" | "eventDateId">> = {},
): Pick<
  AssignedItem,
  "itemId" | "eventDateId" | "records" | "pendingCount"
> => ({
  itemId: over.itemId ?? "item-1",
  eventDateId: over.eventDateId ?? null,
  records: records.map((record) => ({ ...record })),
  pendingCount: records.filter((record) => record.status === "PENDING").length,
});

const a = (id: string) => ({ id, status: "APPROVED" as const });
const p = (id: string) => ({ id, status: "PENDING" as const });

describe("planGroupQuantityChange", () => {
  it("adds only the delta, pending, when the group has pending copies", () => {
    const delta = planGroupQuantityChange(group([p("p1"), p("p2")]), 4, {
      canApprove: true,
    });
    expect(delta.kind).toBe("add");
    expect(delta.toRemove).toEqual([]);
    expect(delta.toAssign).toHaveLength(1);
    expect(delta.toAssign[0]).toMatchObject({
      itemId: "item-1",
      eventDateId: null,
      quantity: 2,
      status: "PENDING",
    });
  });

  it("adds approved copies when the group is fully approved and the viewer can approve", () => {
    const delta = planGroupQuantityChange(
      group([a("a1"), a("a2"), a("a3")]),
      5,
      {
        canApprove: true,
      },
    );
    expect(delta.toAssign[0]).toMatchObject({
      quantity: 2,
      status: "APPROVED",
    });
  });

  it("adds pending copies to an approved group when the viewer cannot approve", () => {
    const delta = planGroupQuantityChange(group([a("a1"), a("a2")]), 4, {
      canApprove: false,
    });
    expect(delta.toAssign[0]).toMatchObject({ quantity: 2, status: "PENDING" });
  });

  it("removes only the delta when decreasing, keeping the oldest copy", () => {
    const delta = planGroupQuantityChange(
      group([a("c0"), a("c1"), a("c2"), a("c3")]),
      1,
      { canApprove: true },
    );
    expect(delta.kind).toBe("remove");
    expect(delta.toAssign).toEqual([]);
    expect(delta.toRemove).toHaveLength(3);
    const removedIds = delta.toRemove.map((spec) => spec.id);
    expect(removedIds).not.toContain("c0");
  });

  it("is a no-op when the count is unchanged", () => {
    const delta = planGroupQuantityChange(group([a("a1"), a("a2")]), 2, {
      canApprove: true,
    });
    expect(delta.kind).toBe("none");
    expect(delta.toAssign).toEqual([]);
    expect(delta.toRemove).toEqual([]);
  });
});

describe("getGroupActionAvailability", () => {
  it("exposes quantity + remove for manage permission, but not lifecycle actions", () => {
    const availability = getGroupActionAvailability(group([a("a1"), a("a2")]), {
      canManage: true,
      canApprove: false,
    });
    expect(availability).toMatchObject({
      canEditQuantity: true,
      canRemove: true,
      canApprove: false,
      canDecline: false,
      canRevoke: false,
      hasAny: true,
    });
  });

  it("hides approve on a fully-approved group but allows decline/revoke", () => {
    const availability = getGroupActionAvailability(group([a("a1"), a("a2")]), {
      canManage: false,
      canApprove: true,
    });
    expect(availability).toMatchObject({
      canEditQuantity: false,
      canRemove: false,
      canApprove: false,
      canDecline: true,
      canRevoke: true,
      hasAny: true,
    });
  });

  it("exposes approve when the group has a pending copy", () => {
    const availability = getGroupActionAvailability(group([a("a1"), p("p1")]), {
      canManage: false,
      canApprove: true,
    });
    expect(availability.canApprove).toBe(true);
  });

  it("has no actions when the viewer lacks both permissions", () => {
    const availability = getGroupActionAvailability(group([a("a1"), p("p1")]), {
      canManage: false,
      canApprove: false,
    });
    expect(availability.hasAny).toBe(false);
  });
});

describe("eligibleIdsForGroupAction", () => {
  it("returns only pending copy ids for approve", () => {
    expect(
      eligibleIdsForGroupAction(group([a("a1"), p("p1"), a("a2")]), "approve"),
    ).toEqual(["p1"]);
  });

  it("returns all active copy ids for revoke", () => {
    expect(
      eligibleIdsForGroupAction(group([a("a1"), p("p1")]), "revoke").sort(),
    ).toEqual(["a1", "p1"]);
  });
});
