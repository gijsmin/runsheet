/**
 * Generic pure model for an item × assignment-scope quantity table — the shared
 * primitive behind the Create Attendee "Assigned items" matrix and the Attendee
 * Detail assigned-items matrix (and reusable for a future order-allocation table).
 *
 * For multi-date events, columns are an `EVENT` (no-date) column — present only
 * when ≥1 non-date-specific item exists — followed by the *selected* event dates
 * in `eventDateOptions` (chronological) order. Never unselected dates; never an
 * all-event grid. An `EVENT` cell is assignable only for non-date-specific items;
 * a date cell only for date-specific items available on that date. Other cells
 * are unavailable (rendered as a muted dash).
 *
 * Single-date (and zero-date) events instead collapse to ONE display-only
 * `Quantity` column: each row keeps a single semantically-keyed cell
 * (`EVENT_COLUMN_KEY` for event-level items, the single date id for date-specific
 * items), so wire mapping and allocation lookups are unchanged — only the visible
 * column layout differs.
 *
 * The per-cell value (and optional status adornment) comes from a `source`
 * callback, so the staged-quantity create surface and the live-allocation detail
 * surface feed the SAME builder. Pure (no React/GraphQL) — unit-testable directly.
 */

import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import { getEventDateMode } from "@/modules/attendees/lib/event-date-behavior";

/**
 * Column key for the non-date-specific ("EVENT") column. Kept as the wire/map
 * value `"default"` so staged quantity maps and `assignItem` inputs stay
 * compatible across the create-attendee migration.
 */
export const EVENT_COLUMN_KEY = "default";

/** Migration alias for {@link EVENT_COLUMN_KEY}; identical value. */
export const DEFAULT_COLUMN_KEY = EVENT_COLUMN_KEY;

/**
 * Display-only column key for the single `Quantity` column rendered in
 * single-date (and zero-date) events. It is NEVER a cell key: cells keep their
 * semantic key (`EVENT_COLUMN_KEY` for event-level items, the date id for
 * date-specific items), so this value can never be persisted or sent to the
 * backend. The `"__…__"` form cannot collide with a real event-date id.
 */
export const QUANTITY_COLUMN_KEY = "__quantity__";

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
  /** `EVENT_COLUMN_KEY`, an event-date id, or `QUANTITY_COLUMN_KEY`. */
  key: string;
  kind: "event" | "date" | "quantity";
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

/** One cell's column placement before the value/status is resolved. */
type CellSpec = { columnKey: string; available: boolean };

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
  const mode = getEventDateMode(eventDateOptions);

  // Columns + the per-item cell layout depend on the event's date mode.
  let columns: ItemAssignmentColumn[];
  let cellSpecsFor: (item: AssignableItemOption) => CellSpec[];

  if (mode.type === "multi") {
    // Multi-date: EVENT (no-date) column + the *selected* dates (chronological
    // order); unknown/stale ids are dropped so a removed date never produces a
    // column. The EVENT column exists only when an item can sit on it.
    const selected = new Set(selectedDateIds);
    const dateColumns = eventDateOptions.filter((date) =>
      selected.has(date.id),
    );
    const hasEventItem = items.some((item) => !item.supportsDates);
    columns = [];
    if (hasEventItem) columns.push({ key: EVENT_COLUMN_KEY, kind: "event" });
    for (const date of dateColumns) {
      columns.push({ key: date.id, kind: "date", date });
    }
    cellSpecsFor = (item) =>
      columns.map((column) => ({
        columnKey: column.key,
        available:
          column.kind === "event"
            ? !item.supportsDates
            : item.supportsDates &&
              item.dates.some((date) => date.id === column.key),
      }));
  } else {
    // Single/zero-date: ONE display-only `Quantity` column. Every row keeps a
    // single semantically-keyed cell so the wire mapping + allocation lookups
    // are unchanged — event-level items → EVENT_COLUMN_KEY (no eventDateId),
    // date-specific items → the single date id. A date-specific item that does
    // not support the single date (or a zero-date event) is unavailable.
    const singleDateId = mode.type === "single" ? mode.dateId : null;
    columns = [{ key: QUANTITY_COLUMN_KEY, kind: "quantity" }];
    cellSpecsFor = (item) => {
      if (!item.supportsDates) {
        return [{ columnKey: EVENT_COLUMN_KEY, available: true }];
      }
      const available =
        singleDateId !== null &&
        item.dates.some((date) => date.id === singleDateId);
      return [{ columnKey: singleDateId ?? EVENT_COLUMN_KEY, available }];
    };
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
    // Cells stay aligned 1:1 with `columns` (single/zero mode → one of each).
    const cells: ItemAssignmentCell[] = cellSpecsFor(item).map((spec) => {
      if (!spec.available) {
        return { columnKey: spec.columnKey, available: false, value: 0 };
      }
      const resolved = source(item.id, spec.columnKey);
      return {
        columnKey: spec.columnKey,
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
