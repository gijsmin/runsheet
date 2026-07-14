import { describe, expect, it } from "vitest";
import {
  checkInActionBarModel,
  deriveLifecycleStage,
  rowMeta,
  rowSubtitle,
  rowSyncBadge,
} from "./attendee-presentation";

describe("checkInActionBarModel", () => {
  const dates = [
    { id: "d1", label: "Fri" },
    { id: "d2", label: "Sat" },
  ];

  it("blocks pending/declined with a reason", () => {
    expect(
      checkInActionBarModel({
        status: "PENDING",
        canPerform: true,
        canUndo: true,
        dates,
        checkedInDateIds: new Set(),
      }),
    ).toEqual({ kind: "none", reason: expect.stringContaining("approved") });
    expect(
      checkInActionBarModel({
        status: "DECLINED",
        canPerform: true,
        canUndo: true,
        dates,
        checkedInDateIds: new Set(),
      }).kind,
    ).toBe("none");
  });

  it("targets the next un-checked date, labelling it when multi-date", () => {
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates,
        checkedInDateIds: new Set(["d1"]),
      }),
    ).toEqual({ kind: "checkIn", dateId: "d2", label: "Check in · Sat" });
  });

  it("uses a plain Check in label for a single date", () => {
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates: [{ id: "d1", label: "Fri" }],
        checkedInDateIds: new Set(),
      }),
    ).toEqual({ kind: "checkIn", dateId: "d1", label: "Check in" });
  });

  it("offers undo only for a fully-checked single date", () => {
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates: [{ id: "d1", label: "Fri" }],
        checkedInDateIds: new Set(["d1"]),
      }),
    ).toEqual({ kind: "undo", dateId: "d1", label: "Undo check-in" });
    // Multi-date fully checked in → no single primary action.
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates,
        checkedInDateIds: new Set(["d1", "d2"]),
      }).kind,
    ).toBe("none");
  });

  it("neutralises the action without check-in permission", () => {
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: false,
        canUndo: false,
        dates,
        checkedInDateIds: new Set(),
      }),
    ).toEqual({ kind: "none", reason: expect.stringContaining("role") });
  });

  it("falls back to a single Event target when there are no dates", () => {
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates: [],
        checkedInDateIds: new Set(),
      }),
    ).toEqual({ kind: "checkIn", dateId: "", label: "Check in" });
  });
});

const ALL_PERMISSIONS = ["checkin.view", "item.view"];

describe("deriveLifecycleStage", () => {
  it("follows server precedence DECLINED > PENDING > CHECKED_IN > ISSUED > APPROVED", () => {
    expect(
      deriveLifecycleStage({
        status: "DECLINED",
        hasActiveCheckIn: true,
        hasIssuedItem: true,
        permissions: ALL_PERMISSIONS,
      }),
    ).toBe("DECLINED");
    expect(
      deriveLifecycleStage({
        status: "PENDING",
        hasActiveCheckIn: true,
        hasIssuedItem: true,
        permissions: ALL_PERMISSIONS,
      }),
    ).toBe("PENDING");
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: true,
        hasIssuedItem: true,
        permissions: ALL_PERMISSIONS,
      }),
    ).toBe("CHECKED_IN");
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: false,
        hasIssuedItem: true,
        permissions: ALL_PERMISSIONS,
      }),
    ).toBe("ISSUED");
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: false,
        hasIssuedItem: false,
        permissions: ALL_PERMISSIONS,
      }),
    ).toBe("APPROVED");
  });

  it("masks signals the viewer may not see", () => {
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: true,
        hasIssuedItem: true,
        permissions: [],
      }),
    ).toBe("APPROVED");
    expect(
      deriveLifecycleStage({
        status: "APPROVED",
        hasActiveCheckIn: false,
        hasIssuedItem: true,
        permissions: ["item.view"],
      }),
    ).toBe("ISSUED");
  });
});

describe("rowSyncBadge", () => {
  it("prioritizes conflict over failure over pending", () => {
    expect(rowSyncBadge("conflict", false)).toBe("conflict");
    expect(rowSyncBadge("synced", true)).toBe("conflict");
    expect(rowSyncBadge("failed", false)).toBe("failed");
    expect(rowSyncBadge("pending", false)).toBe("pending");
    expect(rowSyncBadge("synced", false)).toBeNull();
  });
});

describe("rowSubtitle", () => {
  it("joins display id and guestlist, with a saving placeholder", () => {
    expect(rowSubtitle({ displayId: "VIP-3", guestlistName: "Crew" })).toBe(
      "VIP-3 · Crew",
    );
    expect(rowSubtitle({ displayId: null, guestlistName: "Crew" })).toBe(
      "Saving… · Crew",
    );
    expect(rowSubtitle({ displayId: "GA-1", guestlistName: null })).toBe(
      "GA-1",
    );
  });
});

describe("rowMeta", () => {
  it("appends a lifecycle suffix only for non-approved attendees", () => {
    expect(
      rowMeta({ displayId: "VIP-1", guestlistName: "VIP", status: "APPROVED" }),
    ).toBe("VIP-1 · VIP");
    expect(
      rowMeta({ displayId: "VIP-1", guestlistName: "VIP", status: "PENDING" }),
    ).toBe("VIP-1 · VIP · awaiting approval");
    expect(
      rowMeta({ displayId: "VIP-1", guestlistName: "VIP", status: "DECLINED" }),
    ).toBe("VIP-1 · VIP · declined");
  });
});
