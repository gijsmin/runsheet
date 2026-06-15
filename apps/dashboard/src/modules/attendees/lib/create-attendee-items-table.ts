/**
 * Pure model for the Create Attendee "Initial items" table (the matrix). Turns
 * the guestlist-eligible items + the operator's selected attendee dates + the
 * staged per-cell quantities into the rendered columns/groups/rows, then derives
 * the `assignItem` follow-up inputs from that same model.
 *
 * Strict rules (see the create-attendee plan):
 * - Columns are `Default` (only when ≥1 non-date-specific item exists) followed
 *   by the *selected* attendee dates, in `eventDateOptions` (chronological)
 *   order. Never unselected dates; never an all-event matrix.
 * - A `Default` cell is assignable only for non-date-specific items; a date cell
 *   only for date-specific items available on that date. Other cells are dashed.
 * - Totals + submit inputs count ONLY available, currently-selected, nonzero,
 *   integer cells — stale quantities for removed/unselected dates are ignored.
 *
 * Pure (no React/GraphQL) so it is unit-testable directly.
 */

import type { AssignItemInput } from "@/modules/attendees/api/use-assigned-item-mutations";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";

/** Column key for the non-date-specific ("Default") column. */
export const DEFAULT_COLUMN_KEY = "default";

/** Stable map key for one quantity cell: `"{itemId}::{columnKey}"`. */
export const cellKey = (itemId: string, columnKey: string): string =>
  `${itemId}::${columnKey}`;

export type InitialItemsColumn = {
  /** `DEFAULT_COLUMN_KEY` or an event-date id. */
  key: string;
  kind: "default" | "date";
  /** Present only for date columns (drives the SAT / Jun 20 header). */
  date?: EventDateOption;
};

export type InitialItemsCell = {
  columnKey: string;
  /** Whether this item/column combination can hold a quantity. */
  available: boolean;
  /** Staged quantity (0 for unavailable cells). */
  quantity: number;
};

export type InitialItemsRow = {
  itemId: string;
  name: string;
  category: string | null;
  icon: string | null;
  color: string | null;
  supportsDates: boolean;
  /** Cells aligned 1:1 with `InitialItemsTable.columns`. */
  cells: InitialItemsCell[];
  /** Sum of available, nonzero, integer quantities in this row. */
  total: number;
};

export type InitialItemsGroup = {
  /** Humanized item category ("Credential"); `null` when the item has none. */
  category: string | null;
  rows: InitialItemsRow[];
};

export type InitialItemsTable = {
  columns: InitialItemsColumn[];
  groups: InitialItemsGroup[];
  /** Distinct item types with ≥1 counted cell. */
  itemCount: number;
  /** Sum of all counted quantities. */
  unitCount: number;
};

/** A counted cell is available, on a rendered column, with a positive integer qty. */
const countedQuantity = (cell: InitialItemsCell): number =>
  cell.available && Number.isInteger(cell.quantity) && cell.quantity > 0
    ? cell.quantity
    : 0;

export const buildInitialItemsTable = ({
  items,
  selectedDateIds,
  eventDateOptions,
  quantities,
}: {
  items: readonly AssignableItemOption[];
  selectedDateIds: readonly string[];
  eventDateOptions: readonly EventDateOption[];
  quantities: ReadonlyMap<string, number>;
}): InitialItemsTable => {
  // Selected dates rendered in chronological (source) order; unknown/stale ids
  // are dropped so a removed date never produces a column.
  const selected = new Set(selectedDateIds);
  const dateColumns = eventDateOptions.filter((date) => selected.has(date.id));

  const hasDefaultItem = items.some((item) => !item.supportsDates);
  const columns: InitialItemsColumn[] = [];
  if (hasDefaultItem)
    columns.push({ key: DEFAULT_COLUMN_KEY, kind: "default" });
  for (const date of dateColumns) {
    columns.push({ key: date.id, kind: "date", date });
  }

  const groups: InitialItemsGroup[] = [];
  const groupIndexByCategory = new Map<string, number>();
  let itemCount = 0;
  let unitCount = 0;

  for (const item of items) {
    const cells: InitialItemsCell[] = columns.map((column) => {
      const available =
        column.kind === "default"
          ? !item.supportsDates
          : item.supportsDates &&
            item.dates.some((date) => date.id === column.key);
      const quantity = available
        ? (quantities.get(cellKey(item.id, column.key)) ?? 0)
        : 0;
      return { columnKey: column.key, available, quantity };
    });

    const total = cells.reduce((sum, cell) => sum + countedQuantity(cell), 0);
    if (total > 0) itemCount += 1;
    unitCount += total;

    const row: InitialItemsRow = {
      itemId: item.id,
      name: item.name,
      category: item.category ?? null,
      icon: item.icon ?? null,
      color: item.color ?? null,
      supportsDates: item.supportsDates,
      cells,
      total,
    };

    // Group by category, preserving first-appearance order.
    const groupKey = item.category ?? "";
    const existing = groupIndexByCategory.get(groupKey);
    if (existing === undefined) {
      groupIndexByCategory.set(groupKey, groups.length);
      groups.push({ category: item.category ?? null, rows: [row] });
    } else {
      groups[existing]?.rows.push(row);
    }
  }

  return { columns, groups, itemCount, unitCount };
};

/**
 * Derives the `assignItem` follow-up inputs from a built table. Because the
 * table only carries selected-date columns and available cells, this naturally
 * excludes unselected/removed dates, unavailable cells, and zero/non-integer
 * quantities. `eventDateId` is omitted for the Default column.
 */
export const quantitiesToAssignInputs = (
  table: InitialItemsTable,
): AssignItemInput[] => {
  const inputs: AssignItemInput[] = [];
  for (const group of table.groups) {
    for (const row of group.rows) {
      for (const cell of row.cells) {
        const quantity = countedQuantity(cell);
        if (quantity === 0) continue;
        inputs.push({
          itemId: row.itemId,
          ...(cell.columnKey === DEFAULT_COLUMN_KEY
            ? {}
            : { eventDateId: cell.columnKey }),
          quantity,
          approvalIntent: "PENDING_REVIEW",
        });
      }
    }
  }
  return inputs;
};
