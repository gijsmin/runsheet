import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@runsheet/ui/components/ui/table";
import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import type {
  ItemAssignmentColumn,
  ItemAssignmentRow,
  ItemAssignmentTable,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";

/**
 * Sticky, flexible item column. Pins on the left so item names stay visible when
 * many date columns force horizontal scroll; cells set an opaque bg + a right
 * divider so the scrolling quantity cells pass cleanly underneath.
 */
const ITEM_COLUMN = "sticky left-0 z-20 min-w-[13rem] border-border-1 border-r";
/** Fixed, centered quantity/date column. */
const QUANTITY_COLUMN = "w-[5.5rem] text-center align-middle";
/** Vertical divider between quantity columns (omitted before the first). */
const QUANTITY_DIVIDER = "border-border-1 border-l";

/** Surface-specific copy for the shared shell (keeps it attendee-key-agnostic). */
export type ItemAssignmentTableLabels = {
  /** Item column header, e.g. "Item". */
  itemColumn: string;
  /** EVENT column header + non-date row scope, e.g. "Event". */
  eventColumn: string;
  /** EVENT column subtitle, e.g. "No date". */
  eventColumnSub: string;
  /** Date-specific row scope, e.g. "Date-specific". */
  itemDateSpecific: string;
  /** Tooltip for a show-day column header. */
  showDayTooltip: string;
  /** Tooltip for a non-show date column header. */
  eventDateTooltip: string;
  /** Screen-reader text for an unavailable (dashed) cell. */
  cellUnavailable: string;
};

/** Renders the inner content of one available quantity cell (the shell owns the `<TableCell>`). */
export type ItemAssignmentCellRenderer = (args: {
  cell: ItemAssignmentRow["cells"][number];
  column: ItemAssignmentColumn;
  row: ItemAssignmentRow;
  /** Full date/event label for the cell's column (for aria). */
  columnLabel: string;
}) => ReactNode;

const ColumnHeader = ({
  column,
  labels,
}: {
  column: ItemAssignmentColumn;
  labels: ItemAssignmentTableLabels;
}) => {
  if (column.kind === "event") {
    // The non-date EVENT column is just another quantity column header: same
    // size/weight/font as the date weekdays, only neutral in color.
    return (
      <span className="flex flex-col items-center leading-tight">
        <span className="font-mono font-semibold text-or uppercase tracking-wide">
          {labels.eventColumn}
        </span>
        <span className="font-normal text-or text-text-4">
          {labels.eventColumnSub}
        </span>
      </span>
    );
  }
  // Show days are operationally more important: brand dot + brand weekday.
  // Non-show selected dates stay quiet: a hollow dot + muted weekday.
  const isShowDay = column.date?.isShowDay === true;
  return (
    <span
      className="flex flex-col items-center leading-tight"
      title={isShowDay ? labels.showDayTooltip : labels.eventDateTooltip}
    >
      <span
        className={cn(
          "flex items-center gap-1 font-mono text-or uppercase tracking-wide font-semibold",
          isShowDay && "text-brand",
        )}
      >
        {isShowDay && (
          <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
        )}
        {column.date?.weekday}
      </span>
      <span className="font-normal text-or text-text-4">
        {column.date?.dayLabel}
      </span>
    </span>
  );
};

const ItemRow = ({
  row,
  columns,
  labels,
  renderCell,
  renderRowAccessory,
}: {
  row: ItemAssignmentRow;
  columns: readonly ItemAssignmentColumn[];
  labels: ItemAssignmentTableLabels;
  renderCell: ItemAssignmentCellRenderer;
  renderRowAccessory?: ((row: ItemAssignmentRow) => ReactNode) | undefined;
}) => {
  // Muted secondary line: category + whether the item is date-specific or sits
  // on the EVENT (no-date) column. Explains why some cells are editable and
  // others dashed.
  const scope = row.supportsDates
    ? labels.itemDateSpecific
    : labels.eventColumn;
  const meta = [row.category, scope].filter(Boolean).join(" · ");
  const accessory = renderRowAccessory?.(row);
  return (
    <TableRow className="border-border-1 hover:bg-transparent">
      <TableCell className={cn(ITEM_COLUMN, "bg-card py-2 align-middle")}>
        <div className="flex min-w-0 items-center gap-2.5">
          <AssignedItemGlyph icon={row.icon} color={row.color} size={26} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate font-medium text-foreground text-sm">
              {row.name}
            </div>
            <div className="truncate text-or text-text-3">{meta}</div>
          </div>
          {accessory ? <div className="shrink-0">{accessory}</div> : null}
        </div>
      </TableCell>
      {row.cells.map((cell, index) => {
        const column = columns[index];
        const cellClass = cn(QUANTITY_COLUMN, index > 0 && QUANTITY_DIVIDER);
        if (!cell.available) {
          return (
            <TableCell key={cell.columnKey} className={cellClass}>
              <span className="text-text-4" aria-hidden="true">
                –
              </span>
              <span className="sr-only">{labels.cellUnavailable}</span>
            </TableCell>
          );
        }
        const columnLabel =
          column?.kind === "date"
            ? (column.date?.label ?? "")
            : labels.eventColumn;
        return (
          <TableCell key={cell.columnKey} className={cellClass}>
            {column ? renderCell({ cell, column, row, columnLabel }) : null}
          </TableCell>
        );
      })}
    </TableRow>
  );
};

/**
 * The shared Assigned-items table: assignable item rows in their configured sort
 * order — flat, with no category group rows; each row carries a category/scope
 * metadata line. An `EVENT` column (not date-specific) precedes one column per
 * selected event date. The column header sits on a tinted band, quantity columns
 * are divided by soft vertical borders, and unavailable cells show a muted dash.
 * The item column is sticky-left (opaque bg + right divider) so item names stay
 * visible while many date columns scroll horizontally inside the container.
 *
 * Status-agnostic and copy-agnostic: consumers pass resolved `labels`, a
 * `renderCell` for the available-cell content (a numeric input on create; an
 * input + status adornment on the detail tab), and an optional
 * `renderRowAccessory` (the detail row menu).
 */
export const ItemAssignmentQuantityTable = ({
  table,
  labels,
  renderCell,
  renderRowAccessory,
}: {
  table: ItemAssignmentTable;
  labels: ItemAssignmentTableLabels;
  renderCell: ItemAssignmentCellRenderer;
  renderRowAccessory?: ((row: ItemAssignmentRow) => ReactNode) | undefined;
}) => {
  return (
    // Min width = sticky item column (13rem) + one fixed 5.5rem column each, so
    // the table overflows its container (horizontal scroll) once many dates are
    // selected, while the item column stays pinned on the left.
    <Table
      style={{ minWidth: `calc(13rem + ${table.columns.length} * 5.5rem)` }}
    >
      <TableHeader className="bg-[#f3f4f6] text-[#262626] dark:bg-surface-2 dark:text-text-2">
        <TableRow className="border-border-1 hover:bg-transparent">
          <TableHead
            className={cn(
              ITEM_COLUMN,
              "bg-[#f3f4f6] align-middle text-or uppercase tracking-wide dark:bg-surface-2",
            )}
          >
            {labels.itemColumn}
          </TableHead>
          {table.columns.map((column, index) => (
            <TableHead
              key={column.key}
              className={cn(
                QUANTITY_COLUMN,
                index > 0 && QUANTITY_DIVIDER,
                // Header-only tint for show days — never the body column.
                column.kind === "date" &&
                  column.date?.isShowDay === true &&
                  "bg-brand-soft/15",
              )}
            >
              <ColumnHeader column={column} labels={labels} />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {table.rows.map((row) => (
          <ItemRow
            key={row.itemId}
            row={row}
            columns={table.columns}
            labels={labels}
            renderCell={renderCell}
            renderRowAccessory={renderRowAccessory}
          />
        ))}
      </TableBody>
    </Table>
  );
};
