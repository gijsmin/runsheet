/**
 * Pure date-first re-pivot of the attendee-detail assigned items, for the
 * Overview tab's "what applies to this attendee, and when?" read view.
 *
 * Input is the item-first `AssignedItemGroup[]` already produced by
 * `groupAttendeeDetailItems` (counts + per-date allocations + status). We re-pivot
 * those allocations into one group per event date (plus a trailing `General`
 * group for the not-date-specific allocation). The same item appearing on several
 * dates renders once under each date.
 *
 * No React, no GraphQL, no i18n — grouping/sorting use raw ids + `startsAt`, never
 * display labels, and the General label lives in the component.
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
    for (const allocation of group.allocations) {
      const status = getAttendeeDetailItemStatus(allocation);

      if (allocation.eventDateId === null) {
        generalRows.push({
          rowKey: `${group.groupKey}::${GENERAL_ID}`,
          group,
          count: allocation.count,
          status,
        });
        continue;
      }

      const row: AttendeeOverviewItemRow = {
        rowKey: `${group.groupKey}::${allocation.eventDateId}`,
        group,
        count: allocation.count,
        status,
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
 * A single-allocation projection of a group, scoped to one of its allocations (a
 * date, or the not-date-specific one). Feeding this to the existing
 * `onSaveAllocations`/`onApprove`/`onRemoveGroup` handlers scopes every action to
 * that allocation; passing the full group scopes to all dates. `groupKey` is made
 * unique per allocation so the Items tab's expand/busy state keys per row.
 */
export const projectGroupToAllocation = (
  group: AssignedItemGroup,
  allocation: AssignedItemGroup["allocations"][number],
): AssignedItemGroup => ({
  ...group,
  groupKey: `${group.groupKey}::${allocation.eventDateId ?? GENERAL_ID}`,
  totalCount: allocation.count,
  approvedCount: allocation.approvedCount,
  pendingCount: allocation.pendingCount,
  status: getAttendeeDetailItemStatus(allocation),
  allocations: [allocation],
});

/** One editable per-date Items-tab row: the date-scoped projection + its full group. */
export type AttendeeItemsDateRow = {
  rowKey: string;
  /** Single-allocation projection — the per-date edit/approve/remove target. */
  dateGroup: AssignedItemGroup;
  /** The full parent group — the "remove from all dates" target. */
  fullGroup: AssignedItemGroup;
  /** The row's date label (null for the General group), for per-date confirm copy. */
  dateLabel: string | null;
  /** True when the item applies to more than one allocation (drives "remove all"). */
  spansMultipleDates: boolean;
};

/** A date group / General group of editable per-date Items-tab rows. */
export type AttendeeItemsDateGroup =
  | {
      kind: "date";
      id: string;
      label: string;
      isShowDay: boolean;
      startsAt: string | null;
      rows: AttendeeItemsDateRow[];
    }
  | { kind: "general"; id: typeof GENERAL_ID; rows: AttendeeItemsDateRow[] };

/**
 * Items-tab grouping: the same date grouping/sort as the Overview, but each row
 * carries an editable single-allocation projection + its full group. Reuses
 * `groupAssignedItemsForOverview` so the two surfaces never diverge.
 */
export const groupAssignedItemsForItems = (
  groups: readonly AssignedItemGroup[],
): AttendeeItemsDateGroup[] =>
  groupAssignedItemsForOverview(groups).map((group) => {
    const dateId = group.kind === "date" ? group.id : null;
    const rows = group.rows.flatMap((row): AttendeeItemsDateRow[] => {
      const allocation = row.group.allocations.find((entry) =>
        group.kind === "general"
          ? entry.eventDateId === null
          : entry.eventDateId === dateId,
      );
      if (!allocation) return [];
      return [
        {
          rowKey: row.rowKey,
          dateGroup: projectGroupToAllocation(row.group, allocation),
          fullGroup: row.group,
          dateLabel: allocation.eventDateLabel,
          spansMultipleDates: row.group.allocations.length > 1,
        },
      ];
    });
    return group.kind === "general"
      ? { kind: "general", id: GENERAL_ID, rows }
      : {
          kind: "date",
          id: group.id,
          label: group.label,
          isShowDay: group.isShowDay,
          startsAt: group.startsAt,
          rows,
        };
  });
