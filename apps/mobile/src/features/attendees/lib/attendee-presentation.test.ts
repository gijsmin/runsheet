import { describe, expect, it } from "vitest";
import {
  attendeeDecisionModel,
  checkInActionBarModel,
  checkInPanelModel,
  deliveryState,
  deriveLifecycleStage,
  attendeeCountsLine,
  rowMeta,
  rowRightModel,
  rowSubtitle,
} from "./attendee-presentation";

describe("attendeeDecisionModel", () => {
  it("folds pending items into the decision only with item.approve", () => {
    expect(
      attendeeDecisionModel({ canApproveItems: true, pendingItemCount: 3 }),
    ).toEqual({
      includeItems: true,
      note: "Also approves 3 pending allocations.",
      declineMessage:
        "Also declines 3 pending allocations. Approved and issued items stay untouched.",
    });
    expect(
      attendeeDecisionModel({ canApproveItems: true, pendingItemCount: 1 })
        .note,
    ).toBe("Also approves 1 pending allocation.");
  });

  it("states honestly that items stay pending without item.approve", () => {
    expect(
      attendeeDecisionModel({ canApproveItems: false, pendingItemCount: 2 }),
    ).toEqual({
      includeItems: false,
      note: "Approves the attendee only · 2 allocations stay pending.",
      declineMessage:
        "Declining keeps their items untouched. You can approve them again later.",
    });
    expect(
      attendeeDecisionModel({ canApproveItems: false, pendingItemCount: 1 })
        .note,
    ).toBe("Approves the attendee only · 1 allocation stays pending.");
  });

  it("shows no item scope when nothing is pending", () => {
    expect(
      attendeeDecisionModel({ canApproveItems: true, pendingItemCount: 0 }),
    ).toEqual({
      includeItems: false,
      note: "This attendee is waiting for approval.",
      declineMessage:
        "Declining keeps their items untouched. You can approve them again later.",
    });
  });
});

describe("checkInPanelModel", () => {
  const allDates = [
    { id: "d1", label: "Fri" },
    { id: "d2", label: "Sat" },
    { id: "d3", label: "Sun" },
  ];

  it("keeps an anyway-check-in visible: rows are attended plus checked-in dates", () => {
    const model = checkInPanelModel({
      allDates,
      attendedIds: new Set(["d1"]),
      checkedInDateIds: new Set(["d2"]),
    });
    expect(model.rows).toEqual([
      { id: "d1", label: "Fri", attends: true },
      { id: "d2", label: "Sat", attends: false },
    ]);
    // d2 is checked in, so only d3 is still offerable.
    expect(model.otherDates).toEqual([{ id: "d3", label: "Sun" }]);
  });

  it("collapses a date-less event to the single Event row", () => {
    expect(
      checkInPanelModel({
        allDates: [],
        attendedIds: new Set(),
        checkedInDateIds: new Set(),
      }),
    ).toEqual({
      rows: [{ id: "", label: "Event", attends: true }],
      otherDates: [],
    });
  });

  it("keeps the Event fallback for an attendee on no dates, offering every date", () => {
    const model = checkInPanelModel({
      allDates,
      attendedIds: new Set(),
      checkedInDateIds: new Set(),
    });
    expect(model.rows).toEqual([{ id: "", label: "Event", attends: true }]);
    expect(model.otherDates).toHaveLength(3);
  });

  it("flips a single-date attendee to per-row actions once an anyway-check-in adds a second row", () => {
    const model = checkInPanelModel({
      allDates,
      attendedIds: new Set(["d1"]),
      checkedInDateIds: new Set(["d3"]),
    });
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates: model.rows,
        checkedInDateIds: new Set(["d3"]),
      }),
    ).toEqual({ kind: "rows" });
  });
});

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

  it("hands a multi-date attendee to its rows, whatever is already checked in", () => {
    // A sticky bar would have to pick one of the dates, and the operator can't
    // tell which — so there is no sticky bar at all.
    for (const checkedIn of [[], ["d1"], ["d1", "d2"]]) {
      expect(
        checkInActionBarModel({
          status: "APPROVED",
          canPerform: true,
          canUndo: true,
          dates,
          checkedInDateIds: new Set(checkedIn),
        }),
      ).toEqual({ kind: "rows" });
    }
  });

  it("gives a single date one sticky action", () => {
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates: [{ id: "d1", label: "Fri" }],
        checkedInDateIds: new Set(),
      }),
    ).toEqual({ kind: "checkIn", dateId: "d1", label: "Check in" });
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: true,
        dates: [{ id: "d1", label: "Fri" }],
        checkedInDateIds: new Set(["d1"]),
      }),
    ).toEqual({ kind: "undo", dateId: "d1", label: "Undo check-in" });
  });

  it("states a reason instead of offering an action the role can't take", () => {
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: false,
        canUndo: false,
        dates,
        checkedInDateIds: new Set(),
      }),
    ).toEqual({ kind: "none", reason: expect.stringContaining("role") });
    // Undo-only: the rows still own it, so an undo is reachable.
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: false,
        canUndo: true,
        dates,
        checkedInDateIds: new Set(["d1"]),
      }),
    ).toEqual({ kind: "rows" });
    // Single date, checked in, no undo permission: nothing to offer.
    expect(
      checkInActionBarModel({
        status: "APPROVED",
        canPerform: true,
        canUndo: false,
        dates: [{ id: "d1", label: "Fri" }],
        checkedInDateIds: new Set(["d1"]),
      }),
    ).toEqual({ kind: "none", reason: "Checked in." });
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

describe("deliveryState", () => {
  const state = (
    overrides: Partial<Parameters<typeof deliveryState>[0]> = {},
  ) =>
    deliveryState({
      syncStatus: "synced",
      deletedRemotely: false,
      connected: true,
      ...overrides,
    });

  it("stays silent while a change is being delivered on a live connection", () => {
    expect(state({ syncStatus: "pending", connected: true })).toBe("healthy");
    expect(state()).toBe("healthy");
  });

  it("shows the offline cloud only once delivery is actually blocked", () => {
    expect(state({ syncStatus: "pending", connected: false })).toBe(
      "offlinePending",
    );
  });

  it("keeps a rejected change visible whatever the connection is doing", () => {
    expect(state({ syncStatus: "failed", connected: true })).toBe(
      "needsAttention",
    );
    expect(state({ syncStatus: "failed", connected: false })).toBe(
      "needsAttention",
    );
  });

  it("prioritizes conflict over failure over blocked delivery", () => {
    expect(state({ syncStatus: "conflict" })).toBe("conflict");
    expect(state({ syncStatus: "failed", deletedRemotely: true })).toBe(
      "conflict",
    );
    expect(state({ syncStatus: "failed", connected: false })).toBe(
      "needsAttention",
    );
  });

  it("says nothing about a synced attendee, even offline", () => {
    expect(state({ syncStatus: "synced", connected: false })).toBe("healthy");
  });
});

describe("rowSubtitle", () => {
  it("joins display id and guestlist, falling back when the server hasn't issued an id", () => {
    expect(rowSubtitle({ displayId: "VIP-3", guestlistName: "Crew" })).toBe(
      "VIP-3 · Crew",
    );
    expect(rowSubtitle({ displayId: null, guestlistName: "Crew" })).toBe(
      "New · Crew",
    );
    expect(rowSubtitle({ displayId: "GA-1", guestlistName: null })).toBe(
      "GA-1",
    );
  });
});

describe("rowMeta", () => {
  it("shows guestlist for approved, state for everyone else", () => {
    expect(
      rowMeta({ displayId: "VIP-1", guestlistName: "VIP", status: "APPROVED" }),
    ).toEqual({ text: "VIP-1 \u00b7 VIP", tone: "neutral" });
    expect(
      rowMeta({ displayId: "VIP-1", guestlistName: "VIP", status: "PENDING" }),
    ).toEqual({ text: "VIP-1 \u00b7 Pending approval", tone: "pendingApproval" });
    expect(
      rowMeta({ displayId: "VIP-1", guestlistName: "VIP", status: "DECLINED" }),
    ).toEqual({ text: "VIP-1 \u00b7 Declined", tone: "declined" });
    expect(
      rowMeta({ displayId: null, guestlistName: "VIP", status: "PENDING" }).text,
    ).toBe("New \u00b7 Pending approval");
  });
});

describe("rowRightModel", () => {
  const fmt = (iso: string) => iso.slice(11, 16);
  const base = {
    checkedInAt: null,
    checkInPending: false,
    attendsSelectedDate: true,
    status: "APPROVED",
  } as const;

  it("shows the check-in time, keeping anyway-check-ins visible", () => {
    expect(
      rowRightModel(
        { ...base, checkedInAt: "2026-07-12T07:05:00Z", checkInPending: true },
        fmt,
      ),
    ).toEqual({ kind: "checkedIn", time: "07:05", pendingSync: true });
    expect(
      rowRightModel(
        {
          ...base,
          status: "DECLINED",
          attendsSelectedDate: false,
          checkedInAt: "2026-07-12T07:05:00Z",
        },
        fmt,
      ).kind,
    ).toBe("checkedIn");
  });

  it("marks approved attendees on this date as to go", () => {
    expect(rowRightModel(base, fmt)).toEqual({ kind: "toGo" });
    expect(rowRightModel({ ...base, attendsSelectedDate: false }, fmt)).toEqual(
      { kind: "none" },
    );
    expect(rowRightModel({ ...base, status: "PENDING" }, fmt)).toEqual({
      kind: "none",
    });
    expect(rowRightModel({ ...base, status: "DECLINED" }, fmt)).toEqual({
      kind: "declined",
    });
  });
});

describe("attendeeCountsLine", () => {
  it("reports date progress unfiltered and result counts when filtered", () => {
    expect(
      attendeeCountsLine({
        filtered: false,
        stats: { checkedIn: 142, remaining: 34 },
        resultCount: 0,
        resultCheckedIn: 0,
      }),
    ).toEqual({
      leadCount: 142,
      leadLabel: "checked in",
      tailCount: 34,
      tailLabel: "remaining",
    });
    expect(
      attendeeCountsLine({
        filtered: true,
        stats: { checkedIn: 142, remaining: 34 },
        resultCount: 34,
        resultCheckedIn: 18,
      }),
    ).toEqual({
      leadCount: 34,
      leadLabel: "results",
      tailCount: 18,
      tailLabel: "checked in",
    });
  });
});
