/**
 * Attendee Detail adapter for the shared item-assignment table.
 *
 * Turns the live grouped allocations into the table's per-cell baseline + status,
 * and turns a whole-matrix staged diff into the EXISTING per-item save
 * orchestration (`planAllocationsSave`) — so the detail Items tab reuses the same
 * builder, mutations, and planning as the inline editor it replaces. The EVENT
 * column maps to the not-date-specific (`no-date`) allocation. Pure (no React /
 * GraphQL) — unit-testable directly.
 */

import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import { buildDraftAllocation } from "@/modules/attendees/lib/attendee-detail-item-edit";
import {
  type AssignedItemAllocation,
  type AssignedItemGroup,
  NO_DATE_KEY,
} from "@/modules/attendees/lib/attendee-detail-items";
import {
  type CellAllocationStatus,
  type CellSource,
  cellKey,
  EVENT_COLUMN_KEY,
} from "./item-assignment-table";

/** Column key → allocation key. The EVENT column maps to the `no-date` allocation. */
const allocationKeyForColumn = (itemId: string, columnKey: string): string =>
  columnKey === EVENT_COLUMN_KEY
    ? `${itemId}::${NO_DATE_KEY}`
    : `${itemId}::${columnKey}`;

/** The column key an allocation occupies: EVENT for not-date-specific, else its date id. */
const columnKeyForAllocation = (allocation: AssignedItemAllocation): string =>
  allocation.eventDateId ?? EVENT_COLUMN_KEY;

/**
 * Per-cell allocation status from its active copy counts: `none` when empty,
 * `all-approved` / `all-pending` when uniform, else `mixed`. Finer-grained than
 * the Overview's pending-if-any, so a mixed cell shows a mixed indicator rather
 * than collapsing to one status.
 */
export const cellStatus = (
  allocation:
    | Pick<AssignedItemAllocation, "approvedCount" | "pendingCount">
    | undefined,
): CellAllocationStatus => {
  if (!allocation) return "none";
  const total = allocation.approvedCount + allocation.pendingCount;
  if (total === 0) return "none";
  if (allocation.pendingCount === 0) return "all-approved";
  if (allocation.approvedCount === 0) return "all-pending";
  return "mixed";
};

/**
 * The matrix rows = all items the attendee can be assigned (the eligible
 * catalog), plus a synthesized row for any already-assigned item missing from it
 * — e.g. a read-only viewer whose item query is paused, or an item no longer
 * eligible. Without this a viewer who can't assign would see an empty matrix even
 * with items assigned. A synthesized row's availability comes from its existing
 * allocations (it only needs to render the cells that hold copies).
 */
export const mergeAssignableItemRows = (
  eligibleItems: readonly AssignableItemOption[],
  groups: readonly AssignedItemGroup[],
): AssignableItemOption[] => {
  const eligibleIds = new Set(eligibleItems.map((item) => item.id));
  const merged: AssignableItemOption[] = [...eligibleItems];
  for (const group of groups) {
    if (eligibleIds.has(group.itemId)) continue;
    const dateAllocations = group.allocations.filter(
      (allocation) => allocation.eventDateId !== null,
    );
    const supportsDates = dateAllocations.length > 0;
    merged.push({
      id: group.itemId,
      name: group.name,
      category: group.category,
      icon: group.icon,
      color: group.color,
      supportsDates,
      dates: supportsDates
        ? dateAllocations.map((allocation) => ({
            id: allocation.eventDateId as string,
            label:
              allocation.eventDateLabel ?? (allocation.eventDateId as string),
            weekday: null,
            dayLabel: allocation.eventDateLabel,
            isShowDay: allocation.eventDateIsShowDay,
          }))
        : [],
    });
  }
  return merged;
};

/** Live per-cell baseline counts + status, keyed by `cellKey`. */
export type DetailBaseline = {
  baselineByCell: Map<string, number>;
  statusByCell: Map<string, CellAllocationStatus>;
};

/** Builds the live baseline (current count + status per cell) from the grouped allocations. */
export const buildDetailBaseline = (
  groups: readonly AssignedItemGroup[],
): DetailBaseline => {
  const baselineByCell = new Map<string, number>();
  const statusByCell = new Map<string, CellAllocationStatus>();
  for (const group of groups) {
    for (const allocation of group.allocations) {
      const key = cellKey(group.itemId, columnKeyForAllocation(allocation));
      baselineByCell.set(key, allocation.count);
      statusByCell.set(key, cellStatus(allocation));
    }
  }
  return { baselineByCell, statusByCell };
};

/**
 * Cell source for the detail matrix: the staged value overlays the live baseline
 * count; the status is always the live baseline (a staged-but-unsaved cell keeps
 * its server status until save + refetch).
 */
export const detailCellSource =
  (baseline: DetailBaseline, staged: ReadonlyMap<string, number>): CellSource =>
  (itemId, columnKey) => {
    const key = cellKey(itemId, columnKey);
    return {
      value: staged.get(key) ?? baseline.baselineByCell.get(key) ?? 0,
      status: baseline.statusByCell.get(key) ?? "none",
    };
  };

/**
 * A zero-count draft for the not-date-specific (EVENT) allocation, so the
 * existing batch planner assigns new copies on the EVENT column. Its
 * `allocationKey` matches the grouper's `itemId::no-date`, so the draft collapses
 * into the real allocation after refetch. The EVENT-column twin of
 * `buildDraftAllocation` (which assumes an event date).
 */
export const buildDraftNoDateAllocation = (
  itemId: string,
): AssignedItemAllocation => ({
  allocationKey: `${itemId}::${NO_DATE_KEY}`,
  eventDateId: null,
  eventDateLabel: null,
  eventDateStartsAt: null,
  eventDateIsShowDay: false,
  count: 0,
  approvedCount: 0,
  pendingCount: 0,
  records: [],
});

/** One item's save unit: an (augmented) group + the desired count per allocation key. */
export type ItemSavePlan = {
  group: AssignedItemGroup;
  desiredByKey: Map<string, number>;
};

/**
 * Turns a whole-matrix staged diff (`cellKey → desired quantity`, changed cells
 * only) into one {@link ItemSavePlan} per changed item, ready for the existing
 * `saveAllocations` / `planAllocationsSave` runner. For each changed cell whose
 * allocation does not yet exist (a new date, the EVENT column, or a brand-new
 * item) a zero-count draft allocation is appended so the planner assigns it; the
 * desired count is recorded under that allocation's key. Reuses
 * `buildDraftAllocation` (dates) + `buildDraftNoDateAllocation` (EVENT). No
 * change to `planAllocationsSave` or any mutation — this only constructs the
 * `group` / `desiredByKey` it already accepts.
 */
export const planMatrixSave = ({
  staged,
  groups,
  itemsById,
  eventDateOptionsById,
}: {
  staged: ReadonlyMap<string, number>;
  groups: readonly AssignedItemGroup[];
  itemsById: ReadonlyMap<string, AssignableItemOption>;
  eventDateOptionsById: ReadonlyMap<string, EventDateOption>;
}): ItemSavePlan[] => {
  const cellsByItem = new Map<
    string,
    { columnKey: string; desired: number }[]
  >();
  for (const [key, desired] of staged) {
    const separator = key.indexOf("::");
    if (separator === -1) continue;
    const itemId = key.slice(0, separator);
    const columnKey = key.slice(separator + 2);
    const list = cellsByItem.get(itemId) ?? [];
    list.push({ columnKey, desired });
    cellsByItem.set(itemId, list);
  }

  const plans: ItemSavePlan[] = [];
  for (const [itemId, cells] of cellsByItem) {
    const liveGroup = groups.find((group) => group.groupKey === itemId);
    const item = itemsById.get(itemId);
    // Live group, or a synthesized empty one for a brand-new (never-assigned) item.
    const baseGroup: AssignedItemGroup = liveGroup ?? {
      groupKey: itemId,
      itemId,
      name: item?.name ?? "",
      category: item?.category ?? null,
      icon: item?.icon ?? null,
      color: item?.color ?? null,
      totalCount: 0,
      approvedCount: 0,
      pendingCount: 0,
      status: "pending",
      allocations: [],
    };

    const allocations = [...baseGroup.allocations];
    const byAllocationKey = new Map(
      allocations.map((allocation) => [allocation.allocationKey, allocation]),
    );
    const desiredByKey = new Map<string, number>();

    for (const { columnKey, desired } of cells) {
      const allocationKey = allocationKeyForColumn(itemId, columnKey);
      if (!byAllocationKey.has(allocationKey)) {
        let draft: AssignedItemAllocation | undefined;
        if (columnKey === EVENT_COLUMN_KEY) {
          draft = buildDraftNoDateAllocation(itemId);
        } else {
          const date = eventDateOptionsById.get(columnKey);
          if (date) draft = buildDraftAllocation(itemId, date);
        }
        // Unknown date column (no matching event date) — skip defensively.
        if (!draft) continue;
        allocations.push(draft);
        byAllocationKey.set(allocationKey, draft);
      }
      desiredByKey.set(allocationKey, desired);
    }

    plans.push({ group: { ...baseGroup, allocations }, desiredByKey });
  }

  return plans;
};
