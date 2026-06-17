/**
 * Pure builder for the Attendee Detail assigned-items allocation matrix.
 *
 * Reuses {@link buildItemAssignmentTable} for the structural skeleton (columns =
 * EVENT + selected dates, row order, per-cell availability, the show-day header
 * accents) and enriches every cell with its active-status breakdown
 * (approved/pending/requested), total, and copy records (for cell-scoped
 * approve/decline/revoke). The EVENT column maps to the not-date-specific
 * (`no-date`) allocation.
 *
 * `requested` is part of the model now but has no live backend source, so it is
 * 0 for live data; `requestedByCell` injects non-zero values in stories/tests
 * (including cells with no live allocation, e.g. a request awaiting approval).
 *
 * No React / GraphQL — unit-tested directly.
 */

import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import type {
  AssignedItemCopyRef,
  AssignedItemGroup,
} from "@/modules/attendees/lib/attendee-detail-items";
import type { AllocationStatusBreakdown } from "./allocation-status";
import {
  buildItemAssignmentTable,
  cellKey,
  EVENT_COLUMN_KEY,
  type ItemAssignmentTable,
} from "./item-assignment-table";

export type { AllocationStatusBreakdown } from "./allocation-status";

/** One item × column cell with its active-status breakdown + action targets. */
export type AllocationCell = {
  /** `cellKey(itemId, columnKey)`. */
  key: string;
  itemId: string;
  /** `EVENT_COLUMN_KEY` or an event-date id. */
  columnKey: string;
  /** Event-date id, or null for the EVENT (no-date) column. */
  eventDateId: string | null;
  /** Whether this item/column can hold copies (false → the shell renders a dash). */
  available: boolean;
  breakdown: AllocationStatusBreakdown;
  /** approved + pending + requested. */
  total: number;
  /** Active copies in this cell (PENDING/APPROVED) — the cell-scoped action targets. */
  records: AssignedItemCopyRef[];
  lastUpdatedAt: string | null;
  lastUpdatedBy: string | null;
};

export type AssignedItemsAllocationMatrix = {
  /** Structural model for the shared table shell (carries itemCount + unitCount). */
  table: ItemAssignmentTable;
  /** Every cell (available + unavailable), keyed by `cellKey`. */
  cells: Map<string, AllocationCell>;
  /** Event-wide active totals across counted cells. */
  statusTotals: AllocationStatusBreakdown;
};

/** Per-cell live allocation facts derived from the grouped allocations. */
type CellAllocation = {
  approved: number;
  pending: number;
  records: AssignedItemCopyRef[];
  lastUpdatedAt: string | null;
  lastUpdatedBy: string | null;
};

export const buildAssignedItemsAllocationMatrix = ({
  groups,
  items,
  eventDateOptions,
  selectedDateIds,
  requestedByCell,
}: {
  /** Live grouped allocations (from `groupAttendeeDetailItems`). */
  groups: readonly AssignedItemGroup[];
  /** Matrix rows (eligible catalog merged with already-assigned items). */
  items: readonly AssignableItemOption[];
  eventDateOptions: readonly EventDateOption[];
  selectedDateIds: readonly string[];
  /** cellKey → requested count. Live data passes nothing (requested 0). */
  requestedByCell?: ReadonlyMap<string, number> | undefined;
}): AssignedItemsAllocationMatrix => {
  // Live allocation facts per cell. EVENT column ⇒ the no-date allocation.
  const allocByCell = new Map<string, CellAllocation>();
  for (const group of groups) {
    for (const allocation of group.allocations) {
      const columnKey = allocation.eventDateId ?? EVENT_COLUMN_KEY;
      allocByCell.set(cellKey(group.itemId, columnKey), {
        approved: allocation.approvedCount,
        pending: allocation.pendingCount,
        records: allocation.records,
        lastUpdatedAt: allocation.lastUpdatedAt ?? null,
        lastUpdatedBy: allocation.lastUpdatedBy ?? null,
      });
    }
  }

  const requestedFor = (key: string): number => requestedByCell?.get(key) ?? 0;

  // The structural table's value = total (approved + pending + requested), so its
  // itemCount/unitCount cover every status. `source` is only called for available
  // cells, so requested on an unavailable cell can never leak into the totals.
  const table = buildItemAssignmentTable({
    items,
    selectedDateIds,
    eventDateOptions,
    source: (itemId, columnKey) => {
      const key = cellKey(itemId, columnKey);
      const live = allocByCell.get(key);
      const value =
        (live?.approved ?? 0) + (live?.pending ?? 0) + requestedFor(key);
      return { value };
    },
  });

  const cells = new Map<string, AllocationCell>();
  const statusTotals: AllocationStatusBreakdown = {
    approved: 0,
    pending: 0,
    requested: 0,
  };

  for (const row of table.rows) {
    for (const cell of row.cells) {
      const key = cellKey(row.itemId, cell.columnKey);
      const eventDateId =
        cell.columnKey === EVENT_COLUMN_KEY ? null : cell.columnKey;
      const live = cell.available ? allocByCell.get(key) : undefined;
      const breakdown: AllocationStatusBreakdown = {
        approved: live?.approved ?? 0,
        pending: live?.pending ?? 0,
        requested: cell.available ? requestedFor(key) : 0,
      };
      const total =
        breakdown.approved + breakdown.pending + breakdown.requested;
      cells.set(key, {
        key,
        itemId: row.itemId,
        columnKey: cell.columnKey,
        eventDateId,
        available: cell.available,
        breakdown,
        total,
        records: live?.records ?? [],
        lastUpdatedAt: live?.lastUpdatedAt ?? null,
        lastUpdatedBy: live?.lastUpdatedBy ?? null,
      });
      if (cell.available) {
        statusTotals.approved += breakdown.approved;
        statusTotals.pending += breakdown.pending;
        statusTotals.requested += breakdown.requested;
      }
    }
  }

  return { table, cells, statusTotals };
};
