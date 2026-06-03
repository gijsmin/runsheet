import type { StatusBadgeTone } from "@runsheet/ui/components/data-display/status-badge";
import type {
  AssignedItemsFilterKey,
  AssignedItemStatus,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Static configuration for the assigned-items UI (status mapping, filter chips,
 * and adaptive thresholds). Kept free of React/i18n so it is importable from
 * both helpers and components; i18n keys are resolved at the call site.
 */

/** Lifecycle order — used for dominant-status tie-breaks and sorting. */
export const ASSIGNED_ITEM_STATUS_ORDER: readonly AssignedItemStatus[] = [
  "PENDING",
  "APPROVED",
  "DECLINED",
  "REVOKED",
];

/** Status → StatusBadge tone. */
export const ASSIGNED_ITEM_STATUS_TONE: Record<
  AssignedItemStatus,
  StatusBadgeTone
> = {
  PENDING: "warning",
  APPROVED: "success",
  DECLINED: "danger",
  REVOKED: "neutral",
};

/** Status → i18n key for its human label. */
export const ASSIGNED_ITEM_STATUS_LABEL_KEY: Record<
  AssignedItemStatus,
  string
> = {
  PENDING: "attendees.items.status.pending",
  APPROVED: "attendees.items.status.approved",
  DECLINED: "attendees.items.status.declined",
  REVOKED: "attendees.items.status.revoked",
};

/** Filter chip → i18n label key (order defines render order). */
export const ASSIGNED_ITEM_FILTER_CHIPS: readonly {
  key: AssignedItemsFilterKey;
  labelKey: string;
}[] = [
  { key: "all", labelKey: "attendees.items.filter.all" },
  { key: "pending", labelKey: "attendees.items.filter.pending" },
  { key: "approved", labelKey: "attendees.items.filter.approved" },
  { key: "declined", labelKey: "attendees.items.filter.declined" },
  { key: "downloadable", labelKey: "attendees.items.filter.downloadable" },
];

/** Overview preview shows at most this many rows. */
export const OVERVIEW_PREVIEW_ROW_CAP = 5;

/** Date control switches from chips to a searchable dropdown above this count. */
export const DATE_CHIP_MAX = 5;

/** Multi-date assign preview shows this many dates before "+N more". */
export const MULTI_DATE_PREVIEW_CAP = 5;

/** Inspect dialog shows this many individual copies before "Show more". */
export const INSPECT_COPY_PREVIEW_CAP = 10;

/** Sentinel select value for "all dates" / no specific date. */
export const NO_EVENT_DATE_VALUE = "__no_date__";

/** Group-row key for copies with no event date. */
export const NO_EVENT_DATE_KEY = "no-date";
