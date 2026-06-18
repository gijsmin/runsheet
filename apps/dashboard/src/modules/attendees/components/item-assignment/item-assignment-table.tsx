import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@runsheet/ui/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@runsheet/ui/components/ui/table";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import { cn } from "@runsheet/ui/lib/utils";
import { memo, type ReactNode, useMemo } from "react";
import type { AllocationCell } from "@/modules/attendees/lib/item-assignment/allocation-matrix";
import {
  cellKey,
  type ItemAssignmentColumn,
  type ItemAssignmentRow,
  type ItemAssignmentTable,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import { AllocationCellSheet } from "./allocation-cell-sheet";
import { AssignedItemGlyph } from "./assigned-item-glyph";
import {
  AllocationStatusCell,
  QuantityInputCell,
} from "./item-assignment-cells";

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
  /** Single-date (and zero-date) quantity column header, e.g. "Quantity". */
  quantityColumn: string;
  /** Date-specific row scope, e.g. "Date-specific". */
  itemDateSpecific: string;
  /** Tooltip for a show-day column header. */
  showDayTooltip: string;
  /** Tooltip for a non-show date column header. */
  eventDateTooltip: string;
  /** Screen-reader text for an unavailable (dashed) cell. */
  cellUnavailable: string;
};

type SharedProps = {
  table: ItemAssignmentTable;
  labels: ItemAssignmentTableLabels;
  /** Optional per-row trailing control (the detail row menu); none on create. */
  renderRowAccessory?: ((row: ItemAssignmentRow) => ReactNode) | undefined;
};

/** Create-attendee / new-order surface: a bare numeric quantity input per cell. */
type InputModeProps = SharedProps & {
  mode: "input";
  disabled: boolean;
  onChangeQuantity: (
    itemId: string,
    columnKey: string,
    quantity: number,
  ) => void;
};

/** Attendee-detail surface: total + status underline, click opens a cell popover. */
type DetailModeProps = SharedProps & {
  mode: "detail";
  /** Per-cell allocation breakdown + records, keyed by `cellKey`. */
  cells: ReadonlyMap<string, AllocationCell>;
  /** The open cell's key (drives the selected-cell focus ring), or null. */
  openCellKey: string | null;
  onOpenCellChange: (key: string | null) => void;
  /** The cell whose approved-quantity save is in flight (shows a spinner), or null. */
  savingCellKey: string | null;
  /** Aria label for a cell trigger button. */
  cellAriaLabel: (args: {
    row: ItemAssignmentRow;
    columnLabel: string;
  }) => string;
  /**
   * The cell-details body for an open cell — shared by the desktop popover
   * (`variant: "popover"`) and the mobile bottom sheet (`variant: "sheet"`).
   */
  renderCellPopover: (args: {
    cell: AllocationCell;
    row: ItemAssignmentRow;
    column: ItemAssignmentColumn;
    columnLabel: string;
    variant: "popover" | "sheet";
    /** Whether this cell's approved-quantity save is in flight. */
    saving: boolean;
  }) => ReactNode;
};

export type AssignedItemsAllocationTableProps =
  | InputModeProps
  | DetailModeProps;

/**
 * Renders the inner content of one available cell (the shell owns the
 * `<TableCell>`). `open`/`saving` arrive as args, not closure, so one stable
 * renderer is shared across rows and a popover open or save spinner only
 * re-renders the affected row.
 */
type CellRenderer = (args: {
  cell: ItemAssignmentRow["cells"][number];
  column: ItemAssignmentColumn;
  row: ItemAssignmentRow;
  columnLabel: string;
  open: boolean;
  saving: boolean;
}) => ReactNode;

/**
 * The column a cell renders under, resolved by the cell's index within its row
 * rather than by key. In single/zero-date "Quantity" mode the visible column key
 * (`QUANTITY_COLUMN_KEY`) differs from the cell's semantic `columnKey`, so a
 * key-equality lookup would miss; index alignment holds in every mode (cells are
 * built 1:1 with columns).
 */
const getColumnForCell = (
  table: ItemAssignmentTable,
  row: ItemAssignmentRow,
  cell: { columnKey: string },
): ItemAssignmentColumn | undefined => {
  const index = row.cells.findIndex((c) => c.columnKey === cell.columnKey);
  return index >= 0 ? table.columns[index] : undefined;
};

// Memoized like ItemRow: headers depend only on their (stable) column + labels,
// so opening/saving a cell — which re-renders the table shell — never rebuilds
// the header band.
const ColumnHeader = memo(
  ({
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
    if (column.kind === "quantity") {
      // Single-date (and zero-date) events: one neutral quantity column with no
      // date / no-date distinction (operationally everything is the one date).
      return (
        <span className="flex flex-col items-center leading-tight">
          <span className="font-mono font-semibold text-or uppercase tracking-wide">
            {labels.quantityColumn}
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
            <span
              className="size-1.5 rounded-full bg-brand"
              aria-hidden="true"
            />
          )}
          {column.date?.weekday}
        </span>
        <span className="font-normal text-or text-text-4">
          {column.date?.dayLabel}
        </span>
      </span>
    );
  },
);
ColumnHeader.displayName = "ColumnHeader";

/**
 * One item row. Memoized and fed only its own `openColumnKey`/`savingColumnKey`
 * (the column open/saving within this row, or null) plus a stable `renderCell`,
 * so opening a popover or showing a save spinner re-renders only the row whose
 * primitive changed — not the whole matrix.
 */
const ItemRow = memo(
  ({
    row,
    columns,
    labels,
    openColumnKey,
    savingColumnKey,
    renderCell,
    renderRowAccessory,
  }: {
    row: ItemAssignmentRow;
    columns: readonly ItemAssignmentColumn[];
    labels: ItemAssignmentTableLabels;
    openColumnKey: string | null;
    savingColumnKey: string | null;
    renderCell: CellRenderer;
    renderRowAccessory?: ((row: ItemAssignmentRow) => ReactNode) | undefined;
  }) => {
    // Muted secondary line: category + whether the item is date-specific or sits
    // on the EVENT (no-date) column. Explains why some cells are editable and
    // others dashed. In single/zero-date "Quantity" mode there is no date /
    // no-date distinction, so the scope suffix is dropped (category only).
    const singleQuantity =
      columns.length === 1 && columns[0]?.kind === "quantity";
    const scope = singleQuantity
      ? null
      : row.supportsDates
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
              : column?.kind === "quantity"
                ? labels.quantityColumn
                : labels.eventColumn;
          return (
            <TableCell key={cell.columnKey} className={cellClass}>
              {column
                ? renderCell({
                    cell,
                    column,
                    row,
                    columnLabel,
                    open: cell.columnKey === openColumnKey,
                    saving: cell.columnKey === savingColumnKey,
                  })
                : null}
            </TableCell>
          );
        })}
      </TableRow>
    );
  },
);
ItemRow.displayName = "ItemRow";

/**
 * The shared Assigned-items table: assignable item rows in their configured sort
 * order — flat, with no category group rows; each row carries a category/scope
 * metadata line. An `EVENT` column (not date-specific) precedes one column per
 * selected event date. The column header sits on a tinted band, quantity columns
 * are divided by soft vertical borders, and unavailable cells show a muted dash.
 * The item column is sticky-left (opaque bg + right divider) so item names stay
 * visible while many date columns scroll horizontally inside the container.
 *
 * One component, two modes:
 * - `input` — a numeric quantity input per cell (create-attendee / new order).
 * - `detail` — total + compact status underline; clicking a cell opens the
 *   allocation popover (the Attendee Detail assigned-items matrix).
 */
export const AssignedItemsAllocationTable = (
  props: AssignedItemsAllocationTableProps,
) => {
  const { table, labels, renderRowAccessory } = props;
  // < 768px → tap opens a bottom sheet instead of the floating popover.
  const isMobile = useIsMobile();

  // Pull the mode-specific fields out so the renderer memoizes on their (stable,
  // wrapper-memoized) identities rather than the per-render props object.
  const mode = props.mode;
  const disabled = mode === "input" ? props.disabled : false;
  const onChangeQuantity =
    mode === "input" ? props.onChangeQuantity : undefined;
  const cells = mode === "detail" ? props.cells : undefined;
  const onOpenCellChange =
    mode === "detail" ? props.onOpenCellChange : undefined;
  const cellAriaLabel = mode === "detail" ? props.cellAriaLabel : undefined;
  const renderCellPopover =
    mode === "detail" ? props.renderCellPopover : undefined;

  const renderCell = useMemo<CellRenderer>(
    () =>
      mode === "input"
        ? ({ cell, row, columnLabel }) => (
            <QuantityInputCell
              value={cell.value}
              itemName={row.name}
              columnLabel={columnLabel}
              disabled={disabled}
              onChange={(quantity) =>
                onChangeQuantity?.(row.itemId, cell.columnKey, quantity)
              }
            />
          )
        : ({ cell, row, column, columnLabel, open, saving }) => {
            const key = cellKey(row.itemId, cell.columnKey);
            const allocationCell = cells?.get(key);
            if (!allocationCell) return null;
            const triggerClassName = cn(
              "mx-auto flex h-10 w-14 items-center justify-center rounded-md outline-none transition",
              "hover:bg-hover focus-visible:ring-2 focus-visible:ring-brand",
              open && "ring-2 ring-brand",
            );
            const triggerContent = (
              <AllocationStatusCell
                total={allocationCell.total}
                breakdown={allocationCell.breakdown}
                saving={saving}
              />
            );
            const ariaLabel = cellAriaLabel?.({ row, columnLabel }) ?? "";

            // Mobile: a plain trigger; the single bottom sheet (rendered once
            // below) shows the open cell. Desktop: the floating popover anchored
            // to the cell.
            if (isMobile) {
              return (
                <button
                  type="button"
                  className={triggerClassName}
                  aria-label={ariaLabel}
                  onClick={() => onOpenCellChange?.(key)}
                >
                  {triggerContent}
                </button>
              );
            }
            return (
              <Popover
                open={open}
                onOpenChange={(next) => onOpenCellChange?.(next ? key : null)}
              >
                <PopoverTrigger
                  className={triggerClassName}
                  aria-label={ariaLabel}
                >
                  {triggerContent}
                </PopoverTrigger>
                <PopoverContent className="w-72 p-3">
                  {renderCellPopover?.({
                    cell: allocationCell,
                    row,
                    column,
                    columnLabel,
                    variant: "popover",
                    saving,
                  })}
                </PopoverContent>
              </Popover>
            );
          },
    [
      mode,
      disabled,
      onChangeQuantity,
      cells,
      onOpenCellChange,
      cellAriaLabel,
      renderCellPopover,
      isMobile,
    ],
  );

  // Resolve the open + saving cells once: they drive the per-row open/saving
  // primitives below and the single mobile bottom sheet.
  const detail = props.mode === "detail" ? props : null;
  const openKey = detail?.openCellKey ?? null;
  const openCell = detail && openKey ? detail.cells.get(openKey) : undefined;
  const savingKey = detail?.savingCellKey ?? null;
  const savingCell =
    detail && savingKey ? detail.cells.get(savingKey) : undefined;
  const openRow = openCell
    ? table.rows.find((candidate) => candidate.itemId === openCell.itemId)
    : undefined;
  // Resolve by the cell's position within its row, not by key: in single/zero-date
  // mode the visible column key (QUANTITY_COLUMN_KEY) differs from the cell's
  // semantic key, so a key-equality lookup would miss.
  const openColumn =
    openCell && openRow
      ? getColumnForCell(table, openRow, openCell)
      : undefined;
  const openColumnLabel =
    openColumn?.kind === "date"
      ? (openColumn.date?.label ?? "")
      : openColumn?.kind === "quantity"
        ? labels.quantityColumn
        : labels.eventColumn;

  const matrix = (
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
            openColumnKey={
              openCell?.itemId === row.itemId ? openCell.columnKey : null
            }
            savingColumnKey={
              savingCell?.itemId === row.itemId ? savingCell.columnKey : null
            }
            renderCell={renderCell}
            renderRowAccessory={renderRowAccessory}
          />
        ))}
      </TableBody>
    </Table>
  );

  // Desktop (and input mode): the floating popover lives inside each cell.
  if (!detail || !isMobile) return matrix;

  // Mobile detail: one bottom sheet for the open cell, reusing the same content.
  return (
    <>
      {matrix}
      <AllocationCellSheet
        open={openKey !== null}
        onOpenChange={(next) => {
          if (!next) detail.onOpenCellChange(null);
        }}
        title={openRow?.name ?? ""}
      >
        {openCell && openRow && openColumn
          ? detail.renderCellPopover({
              cell: openCell,
              row: openRow,
              column: openColumn,
              columnLabel: openColumnLabel,
              variant: "sheet",
              saving: savingKey !== null && savingKey === openKey,
            })
          : null}
      </AllocationCellSheet>
    </>
  );
};
