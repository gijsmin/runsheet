import type {
  ItemAssignmentColumn,
  ItemAssignmentRow,
  ItemAssignmentTable,
} from "./item-assignment-table";

type ColumnLabelLabels = {
  eventColumn: string;
  quantityColumn: string;
};

type RowMetaLabels = {
  eventColumn: string;
  itemDateSpecific: string;
};

/**
 * Resolves a visible table column by cell position. In single/zero-date quantity
 * mode the visible column key differs from the cell's semantic key, so index
 * alignment is the stable contract.
 */
export const getColumnForCell = (
  table: ItemAssignmentTable,
  row: ItemAssignmentRow,
  cell: { columnKey: string },
): ItemAssignmentColumn | undefined => {
  const index = row.cells.findIndex((c) => c.columnKey === cell.columnKey);
  return index >= 0 ? table.columns[index] : undefined;
};

/** Display label for a quantity/date/event column. */
export const getColumnLabel = (
  column: ItemAssignmentColumn | undefined,
  labels: ColumnLabelLabels,
): string => {
  if (column?.kind === "date") return column.date?.label ?? "";
  if (column?.kind === "quantity") return labels.quantityColumn;
  return labels.eventColumn;
};

/** Secondary item-row metadata: category plus date/event scope when relevant. */
export const getItemAssignmentRowMeta = (
  row: ItemAssignmentRow,
  columns: readonly ItemAssignmentColumn[],
  labels: RowMetaLabels,
): string => {
  const singleQuantity =
    columns.length === 1 && columns[0]?.kind === "quantity";
  const scope = singleQuantity
    ? null
    : row.supportsDates
      ? labels.itemDateSpecific
      : labels.eventColumn;
  return [row.category, scope].filter(Boolean).join(" · ");
};
