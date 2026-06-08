import { describe, expect, it } from "vitest";
import {
  approvalIntentForStatus,
  computeAssignmentDelta,
  isProtectedCopy,
  planMultiDateAssignment,
  resolveAssignmentEditDate,
  resolveNewCopyStatus,
  totalAssignedCopies,
} from "@/modules/attendees/lib/assigned-items-orchestration";
import type { AssignedItemCopy } from "@/modules/attendees/lib/assigned-items-types";

const copy = (
  id: string,
  createdAt: string,
  overrides: Partial<AssignedItemCopy> = {},
): AssignedItemCopy => ({
  id,
  status: "APPROVED",
  createdAt,
  updatedAt: null,
  deletedAt: null,
  issue: null,
  downloadable: null,
  ...overrides,
});

const target = { itemId: "i1", eventDateId: "d1" as string | null };

describe("resolveNewCopyStatus", () => {
  it("approves new copies immediately for the approve-new intent", () => {
    expect(resolveNewCopyStatus("saveAndApproveNew", true)).toBe("APPROVED");
    expect(resolveNewCopyStatus("saveAndApproveNew", false)).toBe("APPROVED");
  });

  it("starts pending only when the approval flow is enabled", () => {
    expect(resolveNewCopyStatus("save", true)).toBe("PENDING");
    expect(resolveNewCopyStatus("save", false)).toBe("APPROVED");
  });
});

describe("approvalIntentForStatus", () => {
  it("maps a new copy's status to the assign-time approval intent", () => {
    expect(approvalIntentForStatus("PENDING")).toBe("PENDING_REVIEW");
    expect(approvalIntentForStatus("APPROVED")).toBe("APPROVED");
  });

  it("a save-intent quantity increase sends PENDING_REVIEW", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 2 },
      intent: "save",
      approvalEnabled: true,
    });
    const spec = delta.toAssign[0];
    expect(spec?.status).toBe("PENDING");
    expect(approvalIntentForStatus(spec?.status ?? "PENDING")).toBe(
      "PENDING_REVIEW",
    );
  });

  it("approve-new creates new copies as APPROVED directly, not via toApprove", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 2 },
      intent: "saveAndApproveNew",
      approvalEnabled: true,
    });
    const spec = delta.toAssign[0];
    // The new copy carries APPROVED on the assign call itself...
    expect(spec?.status).toBe("APPROVED");
    expect(approvalIntentForStatus(spec?.status ?? "PENDING")).toBe("APPROVED");
    // ...and the new row is never routed through the existing-copy approve list.
    expect(delta.toApprove).toEqual([]);
  });
});

describe("computeAssignmentDelta — quantity increase", () => {
  it("assigns only the delta", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 3 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.kind).toBe("add");
    expect(delta.toAssign).toEqual([
      { itemId: "i1", eventDateId: "d1", quantity: 2, status: "APPROVED" },
    ]);
    expect(delta.toRemove).toEqual([]);
    expect(delta.addedCount).toBe(2);
  });

  it("new copies start pending when approval is enabled and intent is save", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 2 },
      intent: "save",
      approvalEnabled: true,
    });
    expect(delta.toAssign[0]?.status).toBe("PENDING");
    expect(delta.newCopyStatus).toBe("PENDING");
  });
});

describe("computeAssignmentDelta — quantity decrease", () => {
  it("removes only the delta, newest createdAt first", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("old", "2026-06-01T00:00:00Z"),
          copy("mid", "2026-06-02T00:00:00Z"),
          copy("new", "2026-06-03T00:00:00Z"),
        ],
      },
      desired: { ...target, quantity: 1 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.kind).toBe("remove");
    expect(delta.toRemove.map((r) => r.id)).toEqual(["new", "mid"]);
    expect(delta.requiresConfirmation).toBe(false);
  });

  it("prefers removing non-protected copies and flags protected removals", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("issued-new", "2026-06-03T00:00:00Z", {
            issue: {
              issuedAt: "2026-06-15T00:00:00Z",
              issuedByName: "Jules R.",
            },
          }),
          copy("free-old", "2026-06-01T00:00:00Z"),
        ],
      },
      desired: { ...target, quantity: 1 },
      intent: "save",
      approvalEnabled: false,
    });
    // Only one removal needed → the non-protected copy is chosen first.
    expect(delta.toRemove.map((r) => r.id)).toEqual(["free-old"]);
    expect(delta.protectedRemovals).toEqual([]);
    expect(delta.requiresConfirmation).toBe(false);
  });

  it("requires confirmation when a protected copy must be removed", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("issued", "2026-06-03T00:00:00Z", {
            issue: {
              issuedAt: "2026-06-15T00:00:00Z",
              issuedByName: "Jules R.",
            },
          }),
        ],
      },
      desired: { ...target, quantity: 0 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.toRemove.map((r) => r.id)).toEqual(["issued"]);
    expect(delta.protectedRemovals.map((r) => r.id)).toEqual(["issued"]);
    expect(delta.requiresConfirmation).toBe(true);
  });
});

describe("computeAssignmentDelta — item/date replacement", () => {
  it("removes the whole current group and assigns the new group", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("a1", "2026-06-01T00:00:00Z"),
          copy("a2", "2026-06-02T00:00:00Z"),
        ],
      },
      desired: { itemId: "i1", eventDateId: "d2", quantity: 2 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.kind).toBe("replace");
    expect(delta.toRemove.map((r) => r.id).sort()).toEqual(["a1", "a2"]);
    expect(delta.toAssign).toEqual([
      { itemId: "i1", eventDateId: "d2", quantity: 2, status: "APPROVED" },
    ]);
  });

  it("treats an item change as a replacement", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { itemId: "i2", eventDateId: "d1", quantity: 1 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.kind).toBe("replace");
    expect(delta.toAssign[0]?.itemId).toBe("i2");
  });
});

describe("computeAssignmentDelta — approvals + no-op", () => {
  it("approves existing pending copies when intent is saveAndApproveNew", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("approved", "2026-06-01T00:00:00Z", { status: "APPROVED" }),
          copy("pending", "2026-06-02T00:00:00Z", { status: "PENDING" }),
        ],
      },
      desired: { ...target, quantity: 3 },
      intent: "saveAndApproveNew",
      approvalEnabled: true,
    });
    expect(delta.toApprove.map((a) => a.id)).toEqual(["pending"]);
    expect(delta.toAssign[0]?.status).toBe("APPROVED");
  });

  it("never approves copies that are being removed", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("kept-pending", "2026-06-01T00:00:00Z", { status: "PENDING" }),
          copy("dropped-pending", "2026-06-03T00:00:00Z", {
            status: "PENDING",
          }),
        ],
      },
      desired: { ...target, quantity: 1 },
      intent: "saveAndApproveNew",
      approvalEnabled: true,
    });
    // The newest pending copy is removed; only the surviving pending is approved.
    expect(delta.toRemove.map((r) => r.id)).toEqual(["dropped-pending"]);
    expect(delta.toApprove.map((a) => a.id)).toEqual(["kept-pending"]);
  });

  it("approves nothing on a replace (the whole group is removed)", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("pending", "2026-06-01T00:00:00Z", { status: "PENDING" }),
        ],
      },
      desired: { itemId: "i1", eventDateId: "d2", quantity: 1 },
      intent: "saveAndApproveNew",
      approvalEnabled: true,
    });
    expect(delta.kind).toBe("replace");
    expect(delta.toApprove).toEqual([]);
  });

  it("returns kind none with no instructions when nothing changes", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 1 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.kind).toBe("none");
    expect(delta.toAssign).toEqual([]);
    expect(delta.toRemove).toEqual([]);
  });
});

describe("resolveAssignmentEditDate", () => {
  it("requires a date when editing to a date-specific item with multiple dates", () => {
    expect(
      resolveAssignmentEditDate({
        supportsDates: true,
        dates: [{ id: "d1" }, { id: "d2" }],
        selectedDateId: null,
      }),
    ).toEqual({
      eventDateId: null,
      error: "dateRequired",
    });
  });

  it("auto-selects the only valid date for single-date items", () => {
    expect(
      resolveAssignmentEditDate({
        supportsDates: true,
        dates: [{ id: "d1" }],
        selectedDateId: null,
      }),
    ).toEqual({
      eventDateId: "d1",
      error: null,
    });
  });

  it("clears stale selected dates for non-date-specific items", () => {
    expect(
      resolveAssignmentEditDate({
        supportsDates: false,
        dates: [{ id: "d1" }],
        selectedDateId: "d1",
      }),
    ).toEqual({
      eventDateId: null,
      error: null,
    });
  });
});

describe("planMultiDateAssignment", () => {
  it("applies quantity per selected date as separate groups", () => {
    const specs = planMultiDateAssignment({
      itemId: "meal",
      eventDateIds: ["d1", "d2"],
      quantityPerDate: 2,
      intent: "save",
      approvalEnabled: false,
    });
    expect(specs).toEqual([
      { itemId: "meal", eventDateId: "d1", quantity: 2, status: "APPROVED" },
      { itemId: "meal", eventDateId: "d2", quantity: 2, status: "APPROVED" },
    ]);
    expect(totalAssignedCopies(specs)).toBe(4);
  });

  it("supports a single not-date-specific group", () => {
    const specs = planMultiDateAssignment({
      itemId: "vip",
      eventDateIds: [null],
      quantityPerDate: 1,
      intent: "save",
      approvalEnabled: false,
    });
    expect(specs).toEqual([
      { itemId: "vip", eventDateId: null, quantity: 1, status: "APPROVED" },
    ]);
  });
});

describe("isProtectedCopy", () => {
  it("protects issued copies", () => {
    expect(
      isProtectedCopy(
        copy("a1", "2026-06-01T00:00:00Z", {
          issue: { issuedAt: "2026-06-15T00:00:00Z", issuedByName: "Jules R." },
        }),
      ),
    ).toBe(true);
  });

  it("does not protect plain approved copies", () => {
    expect(isProtectedCopy(copy("a1", "2026-06-01T00:00:00Z"))).toBe(false);
  });
});
