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
import { Fragment } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import type {
  InitialItemsCell,
  InitialItemsColumn,
  InitialItemsRow,
  InitialItemsTable,
} from "@/modules/attendees/lib/create-attendee-items-table";

/** Shared quantity-column classes: fixed width, vertical divider, centered. */
const QUANTITY_COLUMN =
  "w-[5.5rem] border-border-1 border-l text-center align-middle";

/** Parse a raw input value into a non-negative integer (empty/invalid → 0). */
const parseQuantity = (raw: string): number => {
  const digits = raw.replace(/\D/g, "");
  return digits === "" ? 0 : Number.parseInt(digits, 10);
};

const ColumnHeader = ({ column }: { column: InitialItemsColumn }) => {
  const t = useTranslation();
  if (column.kind === "default") {
    return (
      <span className="flex flex-col items-center leading-tight">
        <span className="font-semibold text-or text-text-3 uppercase tracking-wide">
          {t("attendees.create.eventColumnLabel")}
        </span>
        <span className="font-normal text-[10px] text-text-4">
          {t("attendees.create.defaultColumnSub")}
        </span>
      </span>
    );
  }
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className="flex items-center gap-1 font-mono text-[10px] text-brand uppercase tracking-wide">
        <span className="size-1.5 rounded-full bg-brand" aria-hidden />
        {column.date?.weekday}
      </span>
      <span className="font-normal text-[11px] text-text-3">
        {column.date?.dayLabel}
      </span>
    </span>
  );
};

const QuantityCell = ({
  cell,
  itemName,
  columnLabel,
  disabled,
  onChange,
}: {
  cell: InitialItemsCell;
  itemName: string;
  columnLabel: string;
  disabled: boolean;
  onChange: (quantity: number) => void;
}) => {
  const t = useTranslation();
  if (!cell.available) {
    return (
      <TableCell className={QUANTITY_COLUMN}>
        <span className="text-text-4" aria-hidden="true">
          –
        </span>
        <span className="sr-only">{t("attendees.create.cellUnavailable")}</span>
      </TableCell>
    );
  }
  return (
    <TableCell className={QUANTITY_COLUMN}>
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
          "mx-auto w-14 px-1 text-center tabular-nums",
          cell.quantity > 0
            ? "font-medium text-foreground"
            : "bg-surface-2 text-text-4",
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
  return (
    <TableRow>
      <TableCell className="py-2 align-middle">
        <div className="flex min-w-0 items-center gap-2.5">
          <AssignedItemGlyph icon={row.icon} color={row.color} size={26} />
          <span className="truncate font-medium text-foreground text-sm">
            {row.name}
          </span>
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
 * The Assigned items matrix: assignable item rows grouped by category, with an
 * `Event` column (not date-specific) plus one column per selected attendee date.
 * Built on the shared `Table` primitive; the header + category subheaders sit on
 * a `bg-surface-2` band, quantity columns are divided by vertical borders, and
 * unavailable cells show a muted dash. Scrolls horizontally inside its own
 * container.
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
  const totalColumns = table.columns.length + 1;

  return (
    <Table className="min-w-[28rem]">
      <TableHeader className="bg-surface-2">
        <TableRow className="hover:bg-transparent">
          <TableHead className="align-middle text-or text-text-3 uppercase tracking-wide">
            {t("attendees.create.itemColumnLabel")}
          </TableHead>
          {table.columns.map((column) => (
            <TableHead
              key={column.key}
              className={cn(
                QUANTITY_COLUMN,
                column.kind === "date" && "bg-brand-soft/30",
              )}
            >
              <ColumnHeader column={column} />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {table.groups.map((group) => (
          <Fragment key={group.category ?? "uncategorized"}>
            <TableRow className="border-border-1 border-y hover:bg-transparent">
              <TableCell
                colSpan={totalColumns}
                className="bg-card py-2 align-middle"
              >
                <span className="font-semibold text-or text-text-3 uppercase tracking-[0.08em]">
                  {group.category}
                </span>
                <span className="ml-2 text-or text-text-4 tabular-nums">
                  {group.rows.length}
                </span>
              </TableCell>
            </TableRow>
            {group.rows.map((row) => (
              <ItemRow
                key={row.itemId}
                row={row}
                columns={table.columns}
                disabled={disabled}
                onChangeQuantity={onChangeQuantity}
              />
            ))}
          </Fragment>
        ))}
      </TableBody>
    </Table>
  );
};
