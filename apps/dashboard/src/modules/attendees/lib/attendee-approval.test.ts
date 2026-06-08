import { describe, expect, it } from "vitest";
import {
  type ApprovableCopy,
  pendingAssignedItemIds,
  planAttendeeApproval,
} from "@/modules/attendees/lib/attendee-approval";

const copies: ApprovableCopy[] = [
  { id: "c1", status: "PENDING" },
  { id: "c2", status: "PENDING" },
  { id: "c3", status: "APPROVED" },
  { id: "c4", status: "DECLINED" },
  { id: "c5", status: "REVOKED" },
];

describe("pendingAssignedItemIds", () => {
  it("returns only the pending copy ids", () => {
    expect(pendingAssignedItemIds(copies)).toEqual(["c1", "c2"]);
  });
});

describe("planAttendeeApproval", () => {
  it("approves the attendee and its pending items, and stays enabled", () => {
    const plan = planAttendeeApproval({
      status: "PENDING",
      copies,
      canApproveItems: true,
    });
    expect(plan.approveAttendee).toBe(true);
    expect(plan.pendingItemIds).toEqual(["c1", "c2"]);
    expect(plan.approveDisabled).toBe(false);
  });

  it("stays enabled to approve leftover pending items even once the attendee is approved", () => {
    const plan = planAttendeeApproval({
      status: "APPROVED",
      copies,
      canApproveItems: true,
    });
    expect(plan.approveAttendee).toBe(false);
    expect(plan.pendingItemIds).toEqual(["c1", "c2"]);
    expect(plan.approveDisabled).toBe(false);
  });

  it("is disabled only once the attendee is approved and no pending items remain", () => {
    const plan = planAttendeeApproval({
      status: "APPROVED",
      copies: [{ id: "c3", status: "APPROVED" }],
      canApproveItems: true,
    });
    expect(plan.approveAttendee).toBe(false);
    expect(plan.pendingItemIds).toEqual([]);
    expect(plan.approveDisabled).toBe(true);
  });

  it("still approves a pending attendee that has no items", () => {
    const plan = planAttendeeApproval({
      status: "PENDING",
      copies: [],
      canApproveItems: true,
    });
    expect(plan.approveAttendee).toBe(true);
    expect(plan.pendingItemIds).toEqual([]);
    expect(plan.approveDisabled).toBe(false);
  });

  it("never touches items without the item-approve permission", () => {
    const pending = planAttendeeApproval({
      status: "PENDING",
      copies,
      canApproveItems: false,
    });
    expect(pending.pendingItemIds).toEqual([]);
    expect(pending.approveDisabled).toBe(false);

    const approved = planAttendeeApproval({
      status: "APPROVED",
      copies,
      canApproveItems: false,
    });
    // No actionable items for this viewer → disabled once the attendee is approved.
    expect(approved.approveDisabled).toBe(true);
  });
});
