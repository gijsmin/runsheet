/**
 * Create Attendee adapter for the shared item-assignment table: a `CellSource`
 * backed by the page's staged per-cell quantity map, plus the `assignItem`
 * follow-up input derivation. Pure (no React/GraphQL) — unit-testable directly.
 */

import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";
import {
  type CellSource,
  cellKey,
  countedValue,
  EVENT_COLUMN_KEY,
  type ItemAssignmentTable,
} from "./item-assignment-table";

/** Cell source backed by the create page's staged per-cell quantity map. */
export const stagedQuantitySource =
  (quantities: ReadonlyMap<string, number>): CellSource =>
  (itemId, columnKey) => ({
    value: quantities.get(cellKey(itemId, columnKey)) ?? 0,
  });

/**
 * Derives the `assignItem` follow-up inputs from a built table. Because the
 * table only carries selected-date columns and available cells, this naturally
 * excludes unselected/removed dates, unavailable cells, and zero/non-integer
 * quantities. `eventDateId` is omitted for the EVENT column.
 */
export const quantitiesToAssignInputs = (
  table: ItemAssignmentTable,
): AssignItemInput[] => {
  const inputs: AssignItemInput[] = [];
  for (const row of table.rows) {
    for (const cell of row.cells) {
      const quantity = countedValue(cell);
      if (quantity === 0) continue;
      inputs.push({
        itemId: row.itemId,
        ...(cell.columnKey === EVENT_COLUMN_KEY
          ? {}
          : { eventDateId: cell.columnKey }),
        quantity,
        approvalIntent: "PENDING_REVIEW",
      });
    }
  }
  return inputs;
};
