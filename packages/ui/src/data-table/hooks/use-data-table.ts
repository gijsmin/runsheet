import type * as React from "react";
import { useCallback, useMemo } from "react";
import type {
  DataTableColumnDef,
  DataTableGrouping,
  DataTableInstance,
  DataTableRowRenderProps,
  DataTableSorting,
  DataTableVirtualization,
} from "../lib/types";

export type UseDataTableOptions<TRow, TSort extends string = string> = {
  name?: string | undefined;
  rows: readonly TRow[];
  columns: readonly DataTableColumnDef<TRow, TSort>[];
  totalCount?: number | null | undefined;
  isInitialLoading?: boolean | undefined;
  error?: unknown;
  sorting?: DataTableSorting<TSort> | undefined;
  onSortingChange?: ((sorting: DataTableSorting<TSort>) => void) | undefined;
  refetch?: (() => void | Promise<void>) | undefined;
  getRowId?: ((row: TRow) => string | number) | undefined;
  rowComponent?: React.ElementType | undefined;
  getRowProps?: ((row: TRow) => DataTableRowRenderProps) | undefined;
  mobileRow?:
    | ((context: { row: TRow; rowIndex: number }) => React.ReactNode)
    | undefined;
  rowClassName?: string | undefined;
  mobileRowClassName?: string | undefined;
  headerClassName?: string | undefined;
  showHeader?: boolean | undefined;
  skeletonRowCount?: number | undefined;
  virtualization?: DataTableVirtualization<TRow> | undefined;
  grouping?: DataTableGrouping<TRow> | undefined;
};

const DEFAULT_SKELETON_ROW_COUNT = 6;

/** Creates the render-state instance consumed by DataTable primitives. */
export const useDataTable = <TRow, TSort extends string = string>({
  name,
  rows,
  columns,
  totalCount = null,
  isInitialLoading = false,
  error = null,
  sorting,
  onSortingChange,
  refetch,
  getRowId,
  rowComponent,
  getRowProps,
  mobileRow,
  rowClassName,
  mobileRowClassName,
  headerClassName,
  showHeader,
  skeletonRowCount = DEFAULT_SKELETON_ROW_COUNT,
  virtualization,
  grouping,
}: UseDataTableOptions<TRow, TSort>): DataTableInstance<TRow, TSort> => {
  const resolveRowId = useCallback(
    (row: TRow) => getRowId?.(row) ?? readRowId(row),
    [getRowId],
  );

  return useMemo(
    () => ({
      name,
      rows,
      columns,
      totalCount,
      isInitialLoading,
      error,
      sorting,
      onSortingChange,
      refetch,
      getRowId: resolveRowId,
      rowComponent,
      getRowProps,
      mobileRow,
      rowClassName,
      mobileRowClassName,
      headerClassName,
      showHeader,
      skeletonRowCount,
      virtualization,
      grouping,
    }),
    [
      columns,
      error,
      getRowProps,
      grouping,
      headerClassName,
      isInitialLoading,
      mobileRow,
      mobileRowClassName,
      name,
      onSortingChange,
      refetch,
      resolveRowId,
      rowClassName,
      rowComponent,
      rows,
      showHeader,
      skeletonRowCount,
      sorting,
      totalCount,
      virtualization,
    ],
  );
};

const readRowId = <TRow>(row: TRow): string | number => {
  if (row && typeof row === "object" && "id" in row) {
    const id = (row as { id?: unknown }).id;
    if (typeof id === "string" || typeof id === "number") return id;
  }
  throw new Error("DataTable rows need getRowId or an id field.");
};
