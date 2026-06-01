import type * as React from "react";
import { Skeleton as SkeletonPrimitive } from "../../components/ui/skeleton";
import { cn } from "../../lib/utils";
import type {
  DataTableColumnSkeleton,
  DataTableInstance,
  DataTableVariant,
} from "../lib/types";
import {
  useDataTableInstanceContext,
  useDataTableRootContext,
} from "./data-table-context";
import {
  getAlignClassName,
  getGridTemplateColumns,
  getMobileListSurfaceClassName,
  getTableSurfaceClassName,
} from "./data-table-helpers";

/** Generated column-aware skeleton for initial table loading. */
export const Skeleton = ({
  className,
  rows,
}: React.ComponentProps<"div"> & {
  rows?: number | undefined;
}) => {
  const instance = useDataTableInstanceContext();
  const { variant } = useDataTableRootContext();
  const gridTemplateColumns = getGridTemplateColumns(instance.columns);
  const rowCount = rows ?? instance.skeletonRowCount;

  if (instance.mobileRow) {
    return (
      <>
        <MobileSkeleton
          className={cn("md:hidden", className)}
          rows={rowCount}
          variant={variant}
        />
        <DesktopSkeleton
          className={cn("hidden md:block", className)}
          rows={rowCount}
          variant={variant}
          instance={instance}
          gridTemplateColumns={gridTemplateColumns}
        />
      </>
    );
  }

  return (
    <DesktopSkeleton
      className={className}
      rows={rowCount}
      variant={variant}
      instance={instance}
      gridTemplateColumns={gridTemplateColumns}
    />
  );
};

const DesktopSkeleton = <TRow, TSort extends string>({
  className,
  rows,
  variant,
  instance,
  gridTemplateColumns,
}: {
  className?: string | undefined;
  rows: number;
  variant: DataTableVariant;
  instance: DataTableInstance<TRow, TSort>;
  gridTemplateColumns: string;
}) => (
  <div
    data-slot="data-table-skeleton"
    role="table"
    aria-busy="true"
    aria-label={instance.name}
    className={cn(getTableSurfaceClassName(variant), className)}
  >
    <div className="overflow-x-auto">
      <div
        role="row"
        tabIndex={-1}
        className={cn(
          "grid min-w-max border-b border-border-1 bg-neutral-100 px-5 py-3 dark:bg-surface-2",
          variant === "full" && "bg-transparent px-6 py-2 dark:bg-transparent",
        )}
        style={{ gridTemplateColumns }}
      >
        {instance.columns.map((column) => (
          <div key={column.id} role="columnheader" tabIndex={-1}>
            <SkeletonPrimitive className="h-2 w-20 bg-surface-3" />
          </div>
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={`row-${rowIndex}`}
          role="row"
          tabIndex={-1}
          className={cn(
            "grid min-w-max items-center border-b border-border-1 bg-white px-5 py-3 last:border-b-0 dark:bg-surface",
            variant === "full" && "px-6",
          )}
          style={{ gridTemplateColumns }}
        >
          {instance.columns.map((column) => (
            <div
              key={column.id}
              role="cell"
              className={cn(
                "min-w-0",
                getAlignClassName(column.align),
                column.cellClassName,
                column.className,
              )}
            >
              <ColumnSkeleton kind={column.skeleton ?? "text"} />
            </div>
          ))}
        </div>
      ))}
    </div>
  </div>
);

const MobileSkeleton = ({
  className,
  rows,
  variant,
}: {
  className?: string | undefined;
  rows: number;
  variant: DataTableVariant;
}) => (
  <div
    data-slot="data-table-mobile-skeleton"
    role="list"
    aria-busy="true"
    className={cn(getMobileListSurfaceClassName(variant), className)}
  >
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <div
        key={`mobile-row-${rowIndex}`}
        role="listitem"
        className="grid grid-cols-[2.75rem_minmax(0,1fr)_4rem] gap-3 border-b border-border-1 bg-white px-5 py-3.5 last:border-b-0 dark:bg-surface"
      >
        <SkeletonPrimitive className="size-11 rounded-xl" />
        <div className="flex min-w-0 flex-col gap-2">
          <SkeletonPrimitive className="h-3.5 w-40 max-w-full" />
          <SkeletonPrimitive className="h-3 w-56 max-w-full" />
          <SkeletonPrimitive className="h-3 w-24 max-w-full" />
        </div>
        <SkeletonPrimitive className="h-5 w-16 rounded-full" />
      </div>
    ))}
  </div>
);

const ColumnSkeleton = ({ kind }: { kind: DataTableColumnSkeleton }) => {
  if (kind === "media") {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <SkeletonPrimitive className="size-10 shrink-0 rounded-lg" />
        <div className="flex min-w-0 flex-col gap-2">
          <SkeletonPrimitive className="h-3 w-48 max-w-full" />
          <SkeletonPrimitive className="h-2.5 w-28 max-w-full" />
        </div>
      </div>
    );
  }
  if (kind === "stacked") {
    return (
      <div className="flex flex-col gap-2">
        <SkeletonPrimitive className="h-3 w-36 max-w-full" />
        <SkeletonPrimitive className="h-2.5 w-24 max-w-full" />
      </div>
    );
  }
  if (kind === "badge") {
    return <SkeletonPrimitive className="h-5 w-20 rounded-full" />;
  }
  if (kind === "number") {
    return <SkeletonPrimitive className="inline-block h-3 w-10" />;
  }
  return <SkeletonPrimitive className="h-3 w-3/4 max-w-full" />;
};
