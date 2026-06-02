import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { cn } from "../../lib/utils";
import { resolveDataTableRowRenderProps } from "../lib/row-render-props";
import type { DataTableColumnDef, DataTableInstance } from "../lib/types";
import { buildVirtualRowStyle } from "../lib/virtual-row-style";
import { useDataTableRootContext } from "./data-table-context";
import {
  getAlignClassName,
  getColumnSortKey,
  getNextSorting,
} from "./data-table-helpers";

export const GeneratedHeaderRow = <TRow, TSort extends string>({
  instance,
  gridTemplateColumns,
}: {
  instance: DataTableInstance<TRow, TSort>;
  gridTemplateColumns: string;
}) => {
  const { variant } = useDataTableRootContext();

  return (
    <div role="rowgroup">
      <div
        role="row"
        tabIndex={-1}
        className={cn(
          "grid min-w-max border-b border-border-1 bg-neutral-100 px-5 py-3 text-or font-medium uppercase tracking-[0.08em] text-text-3 dark:bg-surface-2",
          variant === "full" &&
            "bg-transparent px-6 py-2 text-xs tracking-normal dark:bg-transparent",
          instance.headerClassName,
        )}
        style={{ gridTemplateColumns }}
      >
        {instance.columns.map((column) => (
          <GeneratedHeaderCell
            key={column.id}
            column={column}
            instance={instance}
          />
        ))}
      </div>
    </div>
  );
};

const GeneratedHeaderCell = <TRow, TSort extends string>({
  column,
  instance,
}: {
  column: DataTableColumnDef<TRow, TSort>;
  instance: DataTableInstance<TRow, TSort>;
}) => {
  const sortKey = getColumnSortKey(column);
  const sorted =
    sortKey !== undefined && instance.sorting?.key === sortKey
      ? instance.sorting.direction
      : false;
  const Icon = sorted === "asc" ? ArrowUpIcon : ArrowDownIcon;
  const canSort = sortKey !== undefined && instance.onSortingChange;

  return (
    <div
      role="columnheader"
      tabIndex={-1}
      className={cn(
        "min-w-0 truncate uppercase",
        getAlignClassName(column.align),
        column.headerClassName,
        column.className,
      )}
      aria-sort={
        sorted === "asc"
          ? "ascending"
          : sorted === "desc"
            ? "descending"
            : undefined
      }
    >
      {canSort ? (
        <button
          type="button"
          className={cn(
            "inline-flex max-w-full items-center gap-1 uppercase hover:text-foreground",
            column.align === "right" && "justify-end text-right",
            column.align === "center" && "justify-center text-center",
          )}
          onClick={() =>
            instance.onSortingChange?.(getNextSorting(sortKey, sorted))
          }
        >
          <span className="truncate">{column.header}</span>
          {sorted ? <Icon className="size-3" aria-hidden="true" /> : null}
        </button>
      ) : (
        column.header
      )}
    </div>
  );
};

export const GeneratedRow = <TRow, TSort extends string>({
  row,
  rowIndex,
  instance,
  gridTemplateColumns,
  isPresentationList,
}: {
  row: TRow;
  rowIndex: number;
  instance: DataTableInstance<TRow, TSort>;
  gridTemplateColumns: string;
  isPresentationList: boolean;
}) => {
  const rowProps = instance.getRowProps?.(row) ?? {};
  const { Component, className, style, restRowProps } =
    resolveDataTableRowRenderProps({
      rowComponent: instance.rowComponent,
      rowProps,
    });
  const { variant } = useDataTableRootContext();

  return (
    <Component
      {...restRowProps}
      role={isPresentationList ? undefined : "row"}
      data-slot="data-table-generated-row"
      className={cn(
        "grid min-w-max items-center border-b border-border-1 bg-white px-5 py-3 text-foreground transition-colors last:border-b-0 hover:bg-hover dark:bg-surface",
        variant === "full" && "bg-transparent px-6 dark:bg-transparent",
        instance.rowClassName,
        className,
      )}
      style={{ gridTemplateColumns, ...style }}
    >
      <GeneratedRowCells
        row={row}
        rowIndex={rowIndex}
        columns={instance.columns}
        isPresentationList={isPresentationList}
      />
    </Component>
  );
};

export const VirtualRow = <TRow, TSort extends string>({
  row,
  rowIndex,
  instance,
  gridTemplateColumns,
  start,
  measureElement,
  isPresentationList,
}: {
  row: TRow;
  rowIndex: number;
  instance: DataTableInstance<TRow, TSort>;
  gridTemplateColumns: string;
  start: number;
  measureElement: (node: HTMLElement | null) => void;
  isPresentationList: boolean;
}) => {
  const rowProps = instance.getRowProps?.(row) ?? {};
  const { Component, className, style, restRowProps } =
    resolveDataTableRowRenderProps({
      rowComponent: instance.rowComponent,
      rowProps,
    });
  const { variant } = useDataTableRootContext();

  return (
    <Component
      {...restRowProps}
      ref={measureElement}
      role={isPresentationList ? undefined : "row"}
      data-slot="data-table-generated-row"
      data-index={rowIndex}
      className={cn(
        "grid min-w-max items-center border-b border-border-1 bg-white px-5 py-3 text-foreground transition-colors hover:bg-hover dark:bg-surface",
        variant === "full" && "bg-transparent px-6 dark:bg-transparent",
        instance.rowClassName,
        className,
      )}
      style={{
        ...buildVirtualRowStyle({ start, style }),
        gridTemplateColumns,
      }}
    >
      <GeneratedRowCells
        row={row}
        rowIndex={rowIndex}
        columns={instance.columns}
        isPresentationList={isPresentationList}
      />
    </Component>
  );
};

const GeneratedRowCells = <TRow, TSort extends string>({
  row,
  rowIndex,
  columns,
  isPresentationList,
}: {
  row: TRow;
  rowIndex: number;
  columns: readonly DataTableColumnDef<TRow, TSort>[];
  isPresentationList: boolean;
}) => (
  <>
    {columns.map((column) => (
      <div
        key={column.id}
        role={isPresentationList ? undefined : "cell"}
        className={cn(
          "min-w-0 truncate",
          getAlignClassName(column.align),
          column.cellClassName,
          column.className,
        )}
      >
        {column.cell({ row, rowIndex })}
      </div>
    ))}
  </>
);
