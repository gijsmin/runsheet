/**
 * Generic pure model for an item × assignment-scope quantity table — the shared
 * primitive behind the Create Attendee "Assigned items" matrix and the Attendee
 * Detail assigned-items matrix (and reusable for a future order-allocation table).
 *
 * Columns are an `EVENT` (no-date) column — present only when ≥1 non-date-specific
 * item exists — followed by the *selected* event dates in `eventDateOptions`
 * (chronological) order. Never unselected dates; never an all-event grid. An
 * `EVENT` cell is assignable only for non-date-specific items; a date cell only
 * for date-specific items available on that date. Other cells are unavailable
 * (rendered as a muted dash).
 *
 * The per-cell value (and optional status adornment) comes from a `source`
 * callback, so the staged-quantity create surface and the live-allocation detail
 * surface feed the SAME builder. Pure (no React/GraphQL) — unit-testable directly.
 */

import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";

/**
 * Column key for the non-date-specific ("EVENT") column. Kept as the wire/map
 * value `"default"` so staged quantity maps and `assignItem` inputs stay
 * compatible across the create-attendee migration.
 */
export const EVENT_COLUMN_KEY = "default";

/** Migration alias for {@link EVENT_COLUMN_KEY}; identical value. */
export const DEFAULT_COLUMN_KEY = EVENT_COLUMN_KEY;

/** Stable map key for one cell: `"{itemId}::{columnKey}"`. */
export const cellKey = (itemId: string, columnKey: string): string =>
  `${itemId}::${columnKey}`;

/**
 * Per-cell allocation status adornment. `none` for empty/unstatused cells. The
 * model carries this through untouched; only the detail cell renderer interprets
 * it (the create surface never sets it).
 */
export type CellAllocationStatus =
  | "none"
  | "all-pending"
  | "all-approved"
  | "mixed";

/** Resolves the value (and optional status) for one item/column cell. */
export type CellSource = (
  itemId: string,
  columnKey: string,
) => { value: number; status?: CellAllocationStatus };

export type ItemAssignmentColumn = {
  /** `EVENT_COLUMN_KEY` or an event-date id. */
  key: string;
  kind: "event" | "date";
  /** Present only for date columns (drives the SAT / 20 Jun header). */
  date?: EventDateOption;
};

export type ItemAssignmentCell = {
  columnKey: string;
  /** Whether this item/column combination can hold a value. */
  available: boolean;
  /** Resolved value (0 for unavailable cells). */
  value: number;
  /** Optional status adornment (carried through, never interpreted here). */
  status?: CellAllocationStatus;
};

export type ItemAssignmentRow = {
  itemId: string;
  name: string;
  category: string | null;
  icon: string | null;
  color: string | null;
  supportsDates: boolean;
  /** Cells aligned 1:1 with {@link ItemAssignmentTable.columns}. */
  cells: ItemAssignmentCell[];
  /** Sum of available, nonzero, integer values in this row. */
  total: number;
};

export type ItemAssignmentTable = {
  columns: ItemAssignmentColumn[];
  /** Assignable items in configured sort order — flat, no category grouping. */
  rows: ItemAssignmentRow[];
  /** Distinct item types with ≥1 counted cell. */
  itemCount: number;
  /** Sum of all counted values. */
  unitCount: number;
};

/** A counted cell is available, on a rendered column, with a positive integer value. */
export const countedValue = (cell: ItemAssignmentCell): number =>
  cell.available && Number.isInteger(cell.value) && cell.value > 0
    ? cell.value
    : 0;

export const buildItemAssignmentTable = ({
  items,
  selectedDateIds,
  eventDateOptions,
  source,
}: {
  items: readonly AssignableItemOption[];
  selectedDateIds: readonly string[];
  eventDateOptions: readonly EventDateOption[];
  source: CellSource;
}): ItemAssignmentTable => {
  // Selected dates rendered in chronological (source) order; unknown/stale ids
  // are dropped so a removed date never produces a column.
  const selected = new Set(selectedDateIds);
  const dateColumns = eventDateOptions.filter((date) => selected.has(date.id));

  // The EVENT column exists only when an item can sit on it — i.e. the caller
  // must pass the full assignable-item list, not just the items already in play.
  const hasEventItem = items.some((item) => !item.supportsDates);
  const columns: ItemAssignmentColumn[] = [];
  if (hasEventItem) columns.push({ key: EVENT_COLUMN_KEY, kind: "event" });
  for (const date of dateColumns) {
    columns.push({ key: date.id, kind: "date", date });
  }

  // Flat in configured order — item.sortOrder, then name, then id (matching the
  // Items surface's sort). No category grouping: the metadata line carries it.
  const orderedItems = [...items].sort(
    (a, b) =>
      (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id),
  );

  const rows: ItemAssignmentRow[] = [];
  let itemCount = 0;
  let unitCount = 0;

  for (const item of orderedItems) {
    const cells: ItemAssignmentCell[] = columns.map((column) => {
      const available =
        column.kind === "event"
          ? !item.supportsDates
          : item.supportsDates &&
            item.dates.some((date) => date.id === column.key);
      if (!available) {
        return { columnKey: column.key, available: false, value: 0 };
      }
      const resolved = source(item.id, column.key);
      return {
        columnKey: column.key,
        available: true,
        value: resolved.value,
        ...(resolved.status === undefined ? {} : { status: resolved.status }),
      };
    });

    const total = cells.reduce((sum, cell) => sum + countedValue(cell), 0);
    if (total > 0) itemCount += 1;
    unitCount += total;

    rows.push({
      itemId: item.id,
      name: item.name,
      category: item.category ?? null,
      icon: item.icon ?? null,
      color: item.color ?? null,
      supportsDates: item.supportsDates,
      cells,
      total,
    });
  }

  return { columns, rows, itemCount, unitCount };
};
