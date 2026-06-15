/**
 * Pure date-first re-pivot of the attendee-detail assigned items, for the
 * Overview tab's "what applies to this attendee, and when?" read view.
 *
 * Input is the item-first `AssignedItemGroup[]` already produced by
 * `groupAttendeeDetailItems` (counts + per-date allocations + status). We re-pivot
 * those allocations into one group per event date (plus a trailing `General`
 * group for the not-date-specific allocation). The same item appearing on several
 * dates renders once under each date; its other dates surface as `alsoOnLabels`.
 *
 * No React, no GraphQL, no i18n — grouping/sorting use raw ids + `startsAt`, never
 * display labels, and the General label / "+N more" copy live in the component.
 */
import {
  type AssignedItemGroup,
  getAttendeeDetailItemStatus,
} from "./attendee-detail-items";

const GENERAL_ID = "general";

/** One read-only Overview row: one item's allocation on a single date (or General). */
export type AttendeeOverviewItemRow = {
  /** Stable React key `${groupKey}::${eventDateId ?? "general"}`. */
  rowKey: string;
  /** Parent item group — backs the glyph/name/category + the item-whole action menu. */
  group: AssignedItemGroup;
  /** Active copies applying on this date (component prefixes "N× " only when > 1). */
  count: number;
  /** Per-date headline status (the date allocation's own pending/approved). */
  status: "pending" | "approved";
  /** Other date labels the same item also applies to (chronological; date groups only). */
  alsoOnLabels: string[];
};

/** A date group (one event date) or the trailing not-date-specific `General` group. */
export type AttendeeOverviewGroup =
  | {
      kind: "date";
      /** Event date id (grouping key). */
      id: string;
      label: string;
      isShowDay: boolean;
      startsAt: string | null;
      rows: AttendeeOverviewItemRow[];
    }
  | {
      kind: "general";
      id: typeof GENERAL_ID;
      rows: AttendeeOverviewItemRow[];
    };

/** Nulls/empty sort last; ISO + names compare lexicographically (locale-stable). */
const compareText = (
  a: string | null | undefined,
  b: string | null | undefined,
): number => {
  if (a === b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a < b ? -1 : 1;
};

type DateBucket = {
  id: string;
  label: string;
  isShowDay: boolean;
  startsAt: string | null;
  rows: AttendeeOverviewItemRow[];
};

/**
 * Re-pivots item-first groups into date-first Overview groups.
 *
 * - Each date-specific allocation becomes a row in its event-date group; the
 *   not-date-specific allocation becomes a row in `General`. `General` never holds
 *   date-specific items.
 * - `alsoOnLabels` lists the item's other *date* allocation labels (excludes the
 *   current date and the not-date-specific allocation), already in date order.
 * - Date groups sort by `startsAt` → `label` → `id`; `General` is always last.
 * - Rows keep the incoming category→name order. Buckets are created only when a
 *   row exists, so empty date groups never appear; empty input → `[]`.
 */
export const groupAssignedItemsForOverview = (
  groups: readonly AssignedItemGroup[],
): AttendeeOverviewGroup[] => {
  const dateBuckets = new Map<string, DateBucket>();
  const generalRows: AttendeeOverviewItemRow[] = [];

  for (const group of groups) {
    // Labels for "Also on" come only from this item's *date* allocations.
    const dateAllocations = group.allocations.filter(
      (allocation) => allocation.eventDateId !== null,
    );

    for (const allocation of group.allocations) {
      const status = getAttendeeDetailItemStatus(allocation);

      if (allocation.eventDateId === null) {
        generalRows.push({
          rowKey: `${group.groupKey}::${GENERAL_ID}`,
          group,
          count: allocation.count,
          status,
          alsoOnLabels: [],
        });
        continue;
      }

      const alsoOnLabels = dateAllocations
        .filter((other) => other.eventDateId !== allocation.eventDateId)
        .map((other) => other.eventDateLabel)
        .filter((label): label is string => label !== null && label !== "");

      const row: AttendeeOverviewItemRow = {
        rowKey: `${group.groupKey}::${allocation.eventDateId}`,
        group,
        count: allocation.count,
        status,
        alsoOnLabels,
      };

      const bucket = dateBuckets.get(allocation.eventDateId);
      if (bucket) {
        bucket.rows.push(row);
      } else {
        dateBuckets.set(allocation.eventDateId, {
          id: allocation.eventDateId,
          label: allocation.eventDateLabel ?? "",
          isShowDay: allocation.eventDateIsShowDay,
          startsAt: allocation.eventDateStartsAt,
          rows: [row],
        });
      }
    }
  }

  const result: AttendeeOverviewGroup[] = [...dateBuckets.values()]
    .sort(
      (a, b) =>
        compareText(a.startsAt, b.startsAt) ||
        compareText(a.label, b.label) ||
        compareText(a.id, b.id),
    )
    .map((bucket) => ({ kind: "date" as const, ...bucket }));

  if (generalRows.length > 0) {
    result.push({ kind: "general", id: GENERAL_ID, rows: generalRows });
  }

  return result;
};

/**
 * Caps the "Also on" date list so the row line stays short. Returns the visible
 * labels plus a remainder count (the component appends a "+N more" tail).
 */
export const capAlsoOnLabels = (
  labels: readonly string[],
  cap = 2,
): { shown: string[]; moreCount: number } => {
  const shown = labels.slice(0, cap);
  return { shown, moreCount: Math.max(0, labels.length - shown.length) };
};
