import type { InterpolationValues, TranslationKey } from "@runsheet/i18n";
import type { StatusBadgeTone } from "@runsheet/ui/components/data-display/status-badge";

/** Translate function shape shared by the pure order helpers (testable with `translate`). */
export type OrderTranslate = (
  key: TranslationKey,
  values?: InterpolationValues,
) => string;

/** Client mirror of the `OrderStatus` SDL enum; alignment asserted in `use-orders.ts`. */
export const ORDER_STATUS_VALUES = [
  "DRAFT",
  "SENT",
  "SUBMITTED",
  "CHANGES_REQUESTED",
  "APPROVED",
  "DECLINED",
  "CLOSED",
] as const;

export type OrderStatusValue = (typeof ORDER_STATUS_VALUES)[number];

export const ORDER_STATUS_LABEL_KEY: Record<OrderStatusValue, TranslationKey> =
  {
    DRAFT: "orders.status.draft",
    SENT: "orders.status.sent",
    SUBMITTED: "orders.status.submitted",
    CHANGES_REQUESTED: "orders.status.changesRequested",
    APPROVED: "orders.status.approved",
    DECLINED: "orders.status.declined",
    CLOSED: "orders.status.closed",
  };

export const ORDER_STATUS_TONE: Record<OrderStatusValue, StatusBadgeTone> = {
  DRAFT: "neutral",
  SENT: "info",
  SUBMITTED: "warning",
  CHANGES_REQUESTED: "warning",
  APPROVED: "success",
  DECLINED: "danger",
  CLOSED: "neutral",
};

/** The badge subset that drives the derived list/detail chips (spec 0032 D4). */
export type OrderBadgesLike = {
  pendingReview: boolean;
  overdue: boolean;
  locked: boolean;
  needsPartnerChanges: boolean;
};

export type OrderChip = {
  key: "needsReview" | "overdue" | "locked" | "changesRequested";
  labelKey: TranslationKey;
  /** Pending-children count; present on the needs-review chip only. */
  count?: number;
};

/**
 * Derives the list/detail chips from the API's derived badges — never from
 * stored columns (none exist). Order: review pressure first, then deadline,
 * then portal/lifecycle state.
 */
export const deriveOrderChips = (
  badges: OrderBadgesLike,
  pendingTotal: number,
): OrderChip[] => {
  const chips: OrderChip[] = [];
  if (badges.pendingReview) {
    chips.push({
      key: "needsReview",
      labelKey: "orders.chips.needsReview",
      count: pendingTotal,
    });
  }
  if (badges.overdue) {
    chips.push({ key: "overdue", labelKey: "orders.chips.overdue" });
  }
  if (badges.locked) {
    chips.push({ key: "locked", labelKey: "orders.chips.locked" });
  }
  if (badges.needsPartnerChanges) {
    chips.push({
      key: "changesRequested",
      labelKey: "orders.chips.changesRequested",
    });
  }
  return chips;
};

/** "N allocations" summary copy for the order list. */
export const formatAllocationCount = (
  count: number,
  t: OrderTranslate,
): string => {
  if (count === 0) return t("orders.table.allocationCountZero");
  if (count === 1) return t("orders.table.allocationCountOne");
  return t("orders.table.allocationCountOther", { count });
};
