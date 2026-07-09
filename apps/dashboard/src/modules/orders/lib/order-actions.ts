import type {
  OrderStatusValue,
  OrderTranslate,
} from "@/modules/orders/lib/order-presentation";

export type OrderLifecycleAction =
  | "send"
  | "approve"
  | "decline"
  | "requestChanges"
  | "reopen"
  | "close"
  | "delete";

/**
 * Lifecycle actions offered per stored status — the client mirror of the
 * backend `ORDER_TRANSITIONS` table (spec 0032 §State Transitions). Actions
 * that can never apply in a status are absent (e.g. reopen on closed);
 * actions blocked by permission or pending children render disabled with the
 * reason instead (no silent degradation).
 */
export const ORDER_VISIBLE_ACTIONS: Record<
  OrderStatusValue,
  readonly OrderLifecycleAction[]
> = {
  DRAFT: ["send", "delete", "close"],
  SENT: ["decline", "close"],
  SUBMITTED: ["approve", "requestChanges", "decline", "reopen", "close"],
  CHANGES_REQUESTED: ["approve", "decline", "reopen", "close"],
  APPROVED: ["reopen", "close"],
  DECLINED: ["reopen", "close"],
  CLOSED: [],
};

/** Backend permission key mirrored per action (backend stays authoritative). */
export const ORDER_ACTION_PERMISSION: Record<OrderLifecycleAction, string> = {
  send: "order.send",
  approve: "order.approve",
  decline: "order.decline",
  requestChanges: "order.request_changes",
  reopen: "order.reopen",
  close: "order.close",
  delete: "order.delete",
};

export type OrderPendingCountsLike = {
  pendingAttendees: number;
  pendingAttendeeItems: number;
  pendingOrderItems: number;
  total: number;
};

export type OrderActionAvailability = {
  action: OrderLifecycleAction;
  enabled: boolean;
  /** Product-facing disabled reason; null when enabled. */
  reason: string | null;
};

/**
 * Builds the strict-approve blocked reason with the same copy as the backend's
 * `buildApproveBlockedReason` (spec 0032 D5), e.g. "Resolve 3 pending
 * attendees and 2 pending item requests before approving this order."
 * Returns null at zero pending children.
 */
export const buildApprovePendingReason = (
  counts: OrderPendingCountsLike,
  t: OrderTranslate,
): string | null => {
  const pendingItems = counts.pendingAttendeeItems + counts.pendingOrderItems;
  const parts: string[] = [];
  if (counts.pendingAttendees > 0) {
    parts.push(
      counts.pendingAttendees === 1
        ? t("orders.actions.reasons.pendingAttendeesOne")
        : t("orders.actions.reasons.pendingAttendeesOther", {
            count: counts.pendingAttendees,
          }),
    );
  }
  if (pendingItems > 0) {
    parts.push(
      pendingItems === 1
        ? t("orders.actions.reasons.pendingItemsOne")
        : t("orders.actions.reasons.pendingItemsOther", {
            count: pendingItems,
          }),
    );
  }
  if (parts.length === 0) return null;
  return t("orders.actions.reasons.approvePending", {
    parts: parts.join(t("orders.actions.reasons.pendingPartsJoin")),
  });
};

/**
 * Resolves the visible lifecycle actions for an order with per-action
 * enabled/disabled state and the product-facing disabled reason. UI
 * convenience only — every mutation is enforced server-side.
 */
export const getOrderActionAvailability = (args: {
  status: OrderStatusValue;
  permissions: readonly string[];
  isArchived: boolean;
  pendingCounts: OrderPendingCountsLike;
  t: OrderTranslate;
}): OrderActionAvailability[] => {
  const { status, permissions, isArchived, pendingCounts, t } = args;
  return ORDER_VISIBLE_ACTIONS[status].map((action) => {
    if (isArchived) {
      return {
        action,
        enabled: false,
        reason: t("orders.actions.reasons.archived"),
      };
    }
    if (!permissions.includes(ORDER_ACTION_PERMISSION[action])) {
      return {
        action,
        enabled: false,
        reason: t("orders.actions.reasons.noPermission"),
      };
    }
    if (action === "approve") {
      const pendingReason = buildApprovePendingReason(pendingCounts, t);
      if (pendingReason !== null) {
        return { action, enabled: false, reason: pendingReason };
      }
    }
    return { action, enabled: true, reason: null };
  });
};
