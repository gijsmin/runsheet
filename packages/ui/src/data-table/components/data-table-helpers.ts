import type {
  DataTableColumnAlign,
  DataTableColumnDef,
  DataTableSorting,
  DataTableVariant,
} from "../lib/types";

type SortDirection = "asc" | "desc";
export type SortState = SortDirection | false;

/** Builds the CSS grid template for a table's configured columns. */
export const getGridTemplateColumns = <TRow, TSort extends string>(
  columns: readonly DataTableColumnDef<TRow, TSort>[],
): string => columns.map((column) => column.width ?? "minmax(0,1fr)").join(" ");

/** Resolves the effective sorting key for a column definition. */
export const getColumnSortKey = <TRow, TSort extends string>(
  column: DataTableColumnDef<TRow, TSort>,
): TSort | undefined => {
  if (column.sortKey) return column.sortKey;
  return column.sortable ? (column.id as TSort) : undefined;
};

/** Toggles a sorted column between ascending and descending order. */
export const getNextSorting = <TSort extends string>(
  key: TSort,
  currentDirection: SortState,
): DataTableSorting<TSort> => ({
  key,
  direction: currentDirection === "asc" ? "desc" : "asc",
});

/** Maps table column alignment to utility classes. */
export const getAlignClassName = (
  align: DataTableColumnAlign | undefined,
): string | undefined => {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return undefined;
};

/** Returns the surface classes for a desktop generated table. */
export const getTableSurfaceClassName = (variant: DataTableVariant): string =>
  variant === "full"
    ? "bg-transparent text-sm"
    : "overflow-hidden rounded-lg border border-border bg-white text-sm dark:bg-surface";

/** Returns the surface classes for a mobile generated list. */
export const getMobileListSurfaceClassName = (
  variant: DataTableVariant,
): string =>
  variant === "full"
    ? "bg-transparent text-sm"
    : "overflow-hidden border-y border-border-1 bg-white text-sm dark:bg-surface";
