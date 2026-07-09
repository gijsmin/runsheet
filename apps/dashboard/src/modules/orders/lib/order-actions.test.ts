import { translate } from "@runsheet/i18n";
import { describe, expect, it } from "vitest";
import {
  buildApprovePendingReason,
  getOrderActionAvailability,
  ORDER_VISIBLE_ACTIONS,
} from "@/modules/orders/lib/order-actions";

const ZERO_PENDING = {
  pendingAttendees: 0,
  pendingAttendeeItems: 0,
  pendingOrderItems: 0,
  total: 0,
};

const ALL_ORDER_PERMISSIONS = [
  "order.view",
  "order.send",
  "order.approve",
  "order.decline",
  "order.request_changes",
  "order.reopen",
  "order.close",
  "order.delete",
];

describe("ORDER_VISIBLE_ACTIONS", () => {
  it("offers send and delete only on drafts", () => {
    expect(ORDER_VISIBLE_ACTIONS.DRAFT).toContain("send");
    expect(ORDER_VISIBLE_ACTIONS.DRAFT).toContain("delete");
    for (const status of [
      "SENT",
      "SUBMITTED",
      "CHANGES_REQUESTED",
      "APPROVED",
      "DECLINED",
      "CLOSED",
    ] as const) {
      expect(ORDER_VISIBLE_ACTIONS[status]).not.toContain("send");
      expect(ORDER_VISIBLE_ACTIONS[status]).not.toContain("delete");
    }
  });

  it("never offers reopen on closed orders (closed is terminal)", () => {
    expect(ORDER_VISIBLE_ACTIONS.CLOSED).toEqual([]);
  });

  it("offers requestChanges only from submitted", () => {
    for (const status of [
      "DRAFT",
      "SENT",
      "CHANGES_REQUESTED",
      "APPROVED",
      "DECLINED",
      "CLOSED",
    ] as const) {
      expect(ORDER_VISIBLE_ACTIONS[status]).not.toContain("requestChanges");
    }
    expect(ORDER_VISIBLE_ACTIONS.SUBMITTED).toContain("requestChanges");
  });
});

describe("buildApprovePendingReason", () => {
  it("matches the backend copy for attendees and items", () => {
    expect(
      buildApprovePendingReason(
        {
          pendingAttendees: 3,
          pendingAttendeeItems: 1,
          pendingOrderItems: 1,
          total: 5,
        },
        translate,
      ),
    ).toBe(
      "Resolve 3 pending attendees and 2 pending item requests before approving this order.",
    );
  });

  it("uses singular forms for a single pending row", () => {
    expect(
      buildApprovePendingReason(
        {
          pendingAttendees: 1,
          pendingAttendeeItems: 0,
          pendingOrderItems: 0,
          total: 1,
        },
        translate,
      ),
    ).toBe("Resolve 1 pending attendee before approving this order.");
    expect(
      buildApprovePendingReason(
        {
          pendingAttendees: 0,
          pendingAttendeeItems: 0,
          pendingOrderItems: 1,
          total: 1,
        },
        translate,
      ),
    ).toBe("Resolve 1 pending item request before approving this order.");
  });

  it("returns null at zero pending children", () => {
    expect(buildApprovePendingReason(ZERO_PENDING, translate)).toBeNull();
  });
});

describe("getOrderActionAvailability", () => {
  it("enables approve for a permitted reviewer at zero pending", () => {
    const actions = getOrderActionAvailability({
      status: "SUBMITTED",
      permissions: ALL_ORDER_PERMISSIONS,
      isArchived: false,
      pendingCounts: ZERO_PENDING,
      t: translate,
    });
    const approve = actions.find((entry) => entry.action === "approve");
    expect(approve).toEqual({ action: "approve", enabled: true, reason: null });
  });

  it("disables approve with the pending-children reason", () => {
    const actions = getOrderActionAvailability({
      status: "SUBMITTED",
      permissions: ALL_ORDER_PERMISSIONS,
      isArchived: false,
      pendingCounts: {
        pendingAttendees: 2,
        pendingAttendeeItems: 0,
        pendingOrderItems: 3,
        total: 5,
      },
      t: translate,
    });
    const approve = actions.find((entry) => entry.action === "approve");
    expect(approve?.enabled).toBe(false);
    expect(approve?.reason).toBe(
      "Resolve 2 pending attendees and 3 pending item requests before approving this order.",
    );
  });

  it("disables actions the role lacks, with a visible reason", () => {
    const actions = getOrderActionAvailability({
      status: "SUBMITTED",
      permissions: ["order.view", "order.approve"],
      isArchived: false,
      pendingCounts: ZERO_PENDING,
      t: translate,
    });
    const decline = actions.find((entry) => entry.action === "decline");
    expect(decline?.enabled).toBe(false);
    expect(decline?.reason).toBe(
      translate("orders.actions.reasons.noPermission"),
    );
  });

  it("disables everything on an archived event", () => {
    const actions = getOrderActionAvailability({
      status: "DRAFT",
      permissions: ALL_ORDER_PERMISSIONS,
      isArchived: true,
      pendingCounts: ZERO_PENDING,
      t: translate,
    });
    expect(actions.length).toBeGreaterThan(0);
    for (const entry of actions) {
      expect(entry.enabled).toBe(false);
      expect(entry.reason).toBe(translate("orders.actions.reasons.archived"));
    }
  });
});
