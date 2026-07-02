import { describe, expect, it } from "vitest";
import {
  approvalIntentForStatus,
  computeAssignmentDelta,
  isProtectedCopy,
  resolveNewCopyStatus,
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
  issue: null,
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

  it("approve-new creates new copies as APPROVED directly", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 2 },
      intent: "saveAndApproveNew",
      approvalEnabled: true,
    });
    const spec = delta.toAssign[0];
    // The new copy carries APPROVED on the assign call itself.
    expect(spec?.status).toBe("APPROVED");
    expect(approvalIntentForStatus(spec?.status ?? "PENDING")).toBe("APPROVED");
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
    expect(delta.toAssign).toEqual([
      { itemId: "i1", eventDateId: "d1", quantity: 2, status: "APPROVED" },
    ]);
    expect(delta.toRemove).toEqual([]);
  });

  it("new copies start pending when approval is enabled and intent is save", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 2 },
      intent: "save",
      approvalEnabled: true,
    });
    expect(delta.toAssign[0]?.status).toBe("PENDING");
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
    expect(delta.toRemove.map((r) => r.id)).toEqual(["new", "mid"]);
  });

  it("prefers removing non-protected copies", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("issued-new", "2026-06-03T00:00:00Z", {
            issue: { issuedAt: "2026-06-15T00:00:00Z" },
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
  });

  it("still removes protected copies when nothing else remains", () => {
    const delta = computeAssignmentDelta({
      current: {
        ...target,
        copies: [
          copy("issued", "2026-06-03T00:00:00Z", {
            issue: { issuedAt: "2026-06-15T00:00:00Z" },
          }),
        ],
      },
      desired: { ...target, quantity: 0 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.toRemove.map((r) => r.id)).toEqual(["issued"]);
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
    expect(delta.toRemove.map((r) => r.id)).toEqual(["a1"]);
    expect(delta.toAssign[0]?.itemId).toBe("i2");
  });

  it("returns no instructions when nothing changes", () => {
    const delta = computeAssignmentDelta({
      current: { ...target, copies: [copy("a1", "2026-06-01T00:00:00Z")] },
      desired: { ...target, quantity: 1 },
      intent: "save",
      approvalEnabled: false,
    });
    expect(delta.toAssign).toEqual([]);
    expect(delta.toRemove).toEqual([]);
  });
});

describe("isProtectedCopy", () => {
  it("protects issued copies", () => {
    expect(
      isProtectedCopy(
        copy("a1", "2026-06-01T00:00:00Z", {
          issue: { issuedAt: "2026-06-15T00:00:00Z" },
        }),
      ),
    ).toBe(true);
  });

  it("does not protect plain approved copies", () => {
    expect(isProtectedCopy(copy("a1", "2026-06-01T00:00:00Z"))).toBe(false);
  });
});
