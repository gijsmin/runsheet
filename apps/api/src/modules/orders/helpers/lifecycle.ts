import type { OrderRow, OrderStatus } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

/**
 * The stored transition table (spec 0032 §State Transitions). The two
 * partner-triggered transitions (`sent|changes_requested → submitted`) are
 * listed here so 0033's submit path plugs into the same table; every other
 * edge is internal.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  draft: ["sent", "closed"],
  sent: ["submitted", "declined", "closed"],
  submitted: ["changes_requested", "approved", "declined", "sent", "closed"],
  changes_requested: ["submitted", "approved", "declined", "sent", "closed"],
  approved: ["sent", "closed"],
  declined: ["sent", "closed"],
  closed: [],
};

/**
 * Guards one stored transition. Returns `"noop"` when the order is already at
 * the target (idempotent re-call); throws `INVALID_INPUT` on an illegal edge.
 */
export const assertOrderTransition = (
  from: OrderStatus,
  to: OrderStatus,
): "apply" | "noop" => {
  if (from === to) return "noop";
  if (!ORDER_TRANSITIONS[from].includes(to)) {
    throw new ApiError(
      "INVALID_INPUT",
      `Order cannot move from ${from} to ${to}`,
    );
  }
  return "apply";
};

type PortalGateFields = Pick<
  OrderRow,
  "status" | "portalActive" | "deadlineAt" | "allowEditsAfterSubmit"
>;

/**
 * Derived portal editability (spec 0032 D4): gated by `portal_active`, the
 * lifecycle state, `allow_edits_after_submit`, and the deadline. Server-side
 * source of truth shared with the 0033 write paths.
 */
export const isPortalEditable = (
  order: PortalGateFields,
  now: Date = new Date(),
): boolean => {
  if (!order.portalActive) return false;
  if (order.deadlineAt !== null && order.deadlineAt.getTime() <= now.getTime())
    return false;
  if (order.status === "sent" || order.status === "changes_requested")
    return true;
  if (order.status === "submitted") return order.allowEditsAfterSubmit;
  return false;
};

export type OrderChildCounts = {
  pendingAttendees: number;
  pendingAttendeeItems: number;
  pendingOrderItems: number;
  approvedChildren: number;
  declinedChildren: number;
};

export type OrderDerivedBadges = {
  pendingReview: boolean;
  locked: boolean;
  overdue: boolean;
  portalOpened: boolean;
  partiallyApproved: boolean;
  hasDeclinedRows: boolean;
  needsPartnerChanges: boolean;
};

type BadgeFields = PortalGateFields & Pick<OrderRow, "portalLastOpenedAt">;

/** Derived read-time badges (spec 0032 D4) — never stored. */
export const deriveOrderBadges = (
  order: BadgeFields,
  counts: OrderChildCounts,
  now: Date = new Date(),
): OrderDerivedBadges => {
  const pendingChildren =
    counts.pendingAttendees +
    counts.pendingAttendeeItems +
    counts.pendingOrderItems;
  const inReview =
    order.status === "submitted" || order.status === "changes_requested";
  return {
    pendingReview: inReview && pendingChildren > 0,
    locked: order.status !== "draft" && !isPortalEditable(order, now),
    overdue:
      order.deadlineAt !== null &&
      order.deadlineAt.getTime() <= now.getTime() &&
      (order.status === "draft" ||
        order.status === "sent" ||
        order.status === "changes_requested"),
    portalOpened: order.portalLastOpenedAt !== null,
    partiallyApproved:
      counts.approvedChildren > 0 &&
      (pendingChildren > 0 || counts.declinedChildren > 0),
    hasDeclinedRows: counts.declinedChildren > 0,
    needsPartnerChanges: order.status === "changes_requested",
  };
};

/**
 * Product-facing strict-approve rejection reason (spec 0032 D5), e.g.
 * "Resolve 3 pending attendees and 2 pending item requests before approving
 * this order."
 */
export const buildApproveBlockedReason = (counts: {
  pendingAttendees: number;
  pendingItemRequests: number;
}): string => {
  const parts: string[] = [];
  if (counts.pendingAttendees > 0) {
    parts.push(
      `${counts.pendingAttendees} pending attendee${counts.pendingAttendees === 1 ? "" : "s"}`,
    );
  }
  if (counts.pendingItemRequests > 0) {
    parts.push(
      `${counts.pendingItemRequests} pending item request${counts.pendingItemRequests === 1 ? "" : "s"}`,
    );
  }
  return `Resolve ${parts.join(" and ")} before approving this order.`;
};
