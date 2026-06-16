import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@runsheet/ui/components/ui/table";
import { cn } from "@runsheet/ui/lib/utils";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import type {
  InitialItemsCell,
  InitialItemsColumn,
  InitialItemsRow,
  InitialItemsTable,
} from "@/modules/attendees/lib/create-attendee-items-table";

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

/** Parse a raw input value into a non-negative integer (empty/invalid → 0). */
const parseQuantity = (raw: string): number => {
  const digits = raw.replace(/\D/g, "");
  return digits === "" ? 0 : Number.parseInt(digits, 10);
};

const ColumnHeader = ({ column }: { column: InitialItemsColumn }) => {
  const t = useTranslation();
  if (column.kind === "default") {
    // The non-date "Event" column is just another quantity column header: same
    // size/weight/font as the date weekdays (MON/TUE), only neutral in color —
    // never styled like a show day.
    return (
      <span className="flex flex-col items-center leading-tight">
        <span className="font-mono font-semibold text-or uppercase tracking-wide">
          {t("attendees.create.eventColumnLabel")}
        </span>
        <span className="font-normal text-or text-text-4">
          {t("attendees.create.defaultColumnSub")}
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
      title={t(
        isShowDay
          ? "attendees.create.showDayTooltip"
          : "attendees.create.eventDateTooltip",
      )}
    >
      <span
        className={cn(
          "flex items-center gap-1 font-mono text-or uppercase tracking-wide",
          isShowDay ? "font-semibold text-brand" : "font-normal text-text-3",
        )}
      >
        <span
          className={cn(
            "size-1.5 rounded-full",
            isShowDay ? "bg-brand" : "border border-text-4",
          )}
          aria-hidden
        />
        {column.date?.weekday}
      </span>
      <span className="font-normal text-or text-text-4">
        {column.date?.dayLabel}
      </span>
    </span>
  );
};

const QuantityCell = ({
  cell,
  itemName,
  columnLabel,
  withDivider,
  disabled,
  onChange,
}: {
  cell: InitialItemsCell;
  itemName: string;
  columnLabel: string;
  /** Draw a left divider (every column except the first after the item column). */
  withDivider: boolean;
  disabled: boolean;
  onChange: (quantity: number) => void;
}) => {
  const t = useTranslation();
  const cellClass = cn(QUANTITY_COLUMN, withDivider && QUANTITY_DIVIDER);
  if (!cell.available) {
    return (
      <TableCell className={cellClass}>
        <span className="text-text-4" aria-hidden="true">
          –
        </span>
        <span className="sr-only">{t("attendees.create.cellUnavailable")}</span>
      </TableCell>
    );
  }
  return (
    <TableCell className={cellClass}>
      <Input
        size="sm"
        inputMode="numeric"
        value={String(cell.quantity)}
        disabled={disabled}
        aria-label={t("attendees.create.quantityCellLabel", {
          item: itemName,
          column: columnLabel,
        })}
        onChange={(event) => onChange(parseQuantity(event.target.value))}
        onFocus={(event) => event.currentTarget.select()}
        className={cn(
          "mx-auto w-14 px-1 text-center tabular-nums shadow-none",
          cell.quantity > 0 ? "font-medium text-foreground" : "text-text-4",
        )}
      />
    </TableCell>
  );
};

const ItemRow = ({
  row,
  columns,
  disabled,
  onChangeQuantity,
}: {
  row: InitialItemsRow;
  columns: readonly InitialItemsColumn[];
  disabled: boolean;
  onChangeQuantity: (
    itemId: string,
    columnKey: string,
    quantity: number,
  ) => void;
}) => {
  const t = useTranslation();
  // Muted secondary line: category + whether the item is date-specific or sits
  // on the Event (no-date) column. Helps explain why some cells are editable
  // and others are dashed.
  const scope = row.supportsDates
    ? t("attendees.create.itemDateSpecific")
    : t("attendees.create.eventColumnLabel");
  const meta = [row.category, scope].filter(Boolean).join(" · ");
  return (
    <TableRow className="border-border-1 hover:bg-transparent">
      <TableCell className={cn(ITEM_COLUMN, "bg-card py-2 align-middle")}>
        <div className="flex min-w-0 items-center gap-2.5">
          <AssignedItemGlyph icon={row.icon} color={row.color} size={26} />
          <div className="min-w-0 leading-tight">
            <div className="truncate font-medium text-foreground text-sm">
              {row.name}
            </div>
            <div className="truncate text-or text-text-3">{meta}</div>
          </div>
        </div>
      </TableCell>
      {row.cells.map((cell, index) => {
        const column = columns[index];
        const columnLabel =
          column?.kind === "date"
            ? (column.date?.label ?? "")
            : t("attendees.create.eventColumnLabel");
        return (
          <QuantityCell
            key={cell.columnKey}
            cell={cell}
            itemName={row.name}
            columnLabel={columnLabel}
            withDivider={index > 0}
            disabled={disabled}
            onChange={(quantity) =>
              onChangeQuantity(row.itemId, cell.columnKey, quantity)
            }
          />
        );
      })}
    </TableRow>
  );
};

/**
 * The Assigned items matrix: assignable item rows in their configured sort
 * order — flat, with no category group rows; each row carries a category/scope
 * metadata line instead. An `Event` column (not date-specific) precedes one
 * column per selected attendee date. Built on the shared `Table` primitive; the
 * column header sits on a tinted band, quantity columns are divided by soft
 * vertical borders, and unavailable cells show a muted dash. The item column is
 * sticky-left (opaque bg + right divider) so item names stay visible while many
 * date columns scroll horizontally inside the container.
 */
export const InitialItemsQuantityTable = ({
  table,
  disabled,
  onChangeQuantity,
}: {
  table: InitialItemsTable;
  disabled: boolean;
  onChangeQuantity: (
    itemId: string,
    columnKey: string,
    quantity: number,
  ) => void;
}) => {
  const t = useTranslation();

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
            {t("attendees.create.itemColumnLabel")}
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
              <ColumnHeader column={column} />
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
            disabled={disabled}
            onChangeQuantity={onChangeQuantity}
          />
        ))}
      </TableBody>
    </Table>
  );
};
