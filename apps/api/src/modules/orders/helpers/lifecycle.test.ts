import type { OrderStatus } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import {
  assertOrderTransition,
  buildApproveBlockedReason,
  deriveOrderBadges,
  isPortalEditable,
  ORDER_TRANSITIONS,
} from "./lifecycle";

const ALL_STATUSES: OrderStatus[] = [
  "draft",
  "sent",
  "submitted",
  "changes_requested",
  "approved",
  "declined",
  "closed",
];

describe("assertOrderTransition", () => {
  it("implements the spec transition table exactly", () => {
    const allowed: Array<[OrderStatus, OrderStatus]> = [
      ["draft", "sent"],
      ["draft", "closed"],
      ["sent", "submitted"],
      ["sent", "declined"],
      ["sent", "closed"],
      ["submitted", "changes_requested"],
      ["submitted", "approved"],
      ["submitted", "declined"],
      ["submitted", "sent"],
      ["submitted", "closed"],
      ["changes_requested", "submitted"],
      ["changes_requested", "approved"],
      ["changes_requested", "declined"],
      ["changes_requested", "sent"],
      ["changes_requested", "closed"],
      ["approved", "sent"],
      ["approved", "closed"],
      ["declined", "sent"],
      ["declined", "closed"],
    ];
    const allowedSet = new Set(allowed.map(([from, to]) => `${from}>${to}`));

    for (const from of ALL_STATUSES) {
      for (const to of ALL_STATUSES) {
        if (from === to) {
          expect(assertOrderTransition(from, to)).toBe("noop");
        } else if (allowedSet.has(`${from}>${to}`)) {
          expect(assertOrderTransition(from, to)).toBe("apply");
        } else {
          expect(() => assertOrderTransition(from, to)).toThrow(/cannot move/);
        }
      }
    }
  });

  it("keeps closed terminal and reopen unavailable from closed", () => {
    expect(ORDER_TRANSITIONS.closed).toEqual([]);
    expect(() => assertOrderTransition("closed", "sent")).toThrow();
  });
});

describe("isPortalEditable", () => {
  const base = {
    portalActive: true,
    deadlineAt: null,
    allowEditsAfterSubmit: false,
  };
  it("gates on portal_active, status, deadline, and allow_edits_after_submit", () => {
    expect(isPortalEditable({ ...base, status: "sent" })).toBe(true);
    expect(isPortalEditable({ ...base, status: "changes_requested" })).toBe(
      true,
    );
    expect(isPortalEditable({ ...base, status: "submitted" })).toBe(false);
    expect(
      isPortalEditable({
        ...base,
        status: "submitted",
        allowEditsAfterSubmit: true,
      }),
    ).toBe(true);
    expect(isPortalEditable({ ...base, status: "approved" })).toBe(false);
    expect(isPortalEditable({ ...base, status: "declined" })).toBe(false);
    expect(isPortalEditable({ ...base, status: "closed" })).toBe(false);
    expect(
      isPortalEditable({ ...base, status: "sent", portalActive: false }),
    ).toBe(false);
    const past = new Date(Date.now() - 60_000);
    const future = new Date(Date.now() + 60_000);
    expect(
      isPortalEditable({ ...base, status: "sent", deadlineAt: past }),
    ).toBe(false);
    expect(
      isPortalEditable({ ...base, status: "sent", deadlineAt: future }),
    ).toBe(true);
  });
});

describe("deriveOrderBadges", () => {
  const zeroCounts = {
    pendingAttendees: 0,
    pendingAttendeeItems: 0,
    pendingOrderItems: 0,
    approvedChildren: 0,
    declinedChildren: 0,
  };
  const base = {
    status: "submitted" as OrderStatus,
    portalActive: true,
    deadlineAt: null,
    allowEditsAfterSubmit: false,
    portalLastOpenedAt: null,
  };

  it("derives pendingReview from child counters in review states only", () => {
    const counts = { ...zeroCounts, pendingAttendees: 3 };
    expect(deriveOrderBadges(base, counts).pendingReview).toBe(true);
    expect(
      deriveOrderBadges({ ...base, status: "sent" }, counts).pendingReview,
    ).toBe(false);
    expect(deriveOrderBadges(base, zeroCounts).pendingReview).toBe(false);
  });

  it("derives overdue only for pre-submission statuses with a past deadline", () => {
    const past = new Date(Date.now() - 60_000);
    for (const status of ["draft", "sent", "changes_requested"] as const) {
      expect(
        deriveOrderBadges({ ...base, status, deadlineAt: past }, zeroCounts)
          .overdue,
      ).toBe(true);
    }
    for (const status of [
      "submitted",
      "approved",
      "declined",
      "closed",
    ] as const) {
      expect(
        deriveOrderBadges({ ...base, status, deadlineAt: past }, zeroCounts)
          .overdue,
      ).toBe(false);
    }
  });

  it("derives partial approval, declined rows, and partner-changes flags", () => {
    const mixed = {
      ...zeroCounts,
      approvedChildren: 5,
      declinedChildren: 2,
    };
    const badges = deriveOrderBadges(base, mixed);
    expect(badges.partiallyApproved).toBe(true);
    expect(badges.hasDeclinedRows).toBe(true);
    expect(badges.needsPartnerChanges).toBe(false);
    expect(
      deriveOrderBadges({ ...base, status: "changes_requested" }, zeroCounts)
        .needsPartnerChanges,
    ).toBe(true);
    expect(
      deriveOrderBadges(base, { ...zeroCounts, approvedChildren: 5 })
        .partiallyApproved,
    ).toBe(false);
  });
});

describe("buildApproveBlockedReason", () => {
  it("matches the spec copy shape", () => {
    expect(
      buildApproveBlockedReason({
        pendingAttendees: 3,
        pendingItemRequests: 2,
      }),
    ).toBe(
      "Resolve 3 pending attendees and 2 pending item requests before approving this order.",
    );
    expect(
      buildApproveBlockedReason({
        pendingAttendees: 1,
        pendingItemRequests: 0,
      }),
    ).toBe("Resolve 1 pending attendee before approving this order.");
    expect(
      buildApproveBlockedReason({
        pendingAttendees: 0,
        pendingItemRequests: 1,
      }),
    ).toBe("Resolve 1 pending item request before approving this order.");
  });
});
