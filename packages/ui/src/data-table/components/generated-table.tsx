import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import type * as React from "react";
import { useCallback, useEffect, useRef } from "react";
import { useMediaQuery } from "../../hooks/use-media-query";
import { cn } from "../../lib/utils";
import { useDataTableFlatItems } from "../hooks/use-data-table-flat-items";
import type { DataTableGroupingState } from "../hooks/use-data-table-grouping";
import { useVirtualizedScroll } from "../hooks/use-virtualized-scroll";
import {
  DEFAULT_ESTIMATE_GROUP_HEADER_HEIGHT,
  DEFAULT_ESTIMATE_ROW_HEIGHT,
  DEFAULT_VIRTUALIZATION_OVERSCAN,
} from "../lib/constants";
import { buildGroupAccessibleLabel } from "../lib/grouping";
import { resolveGeneratedTableRenderPlan } from "../lib/render-plan";
import { resolveDataTableRowRenderProps } from "../lib/row-render-props";
import type { DataTableColumnDef, DataTableInstance } from "../lib/types";
import {
  type DataTableFlatItem,
  getFlatItemKey,
  hasResultSetChanged,
  isApproachingEnd,
  resolveLastVisibleIndex,
  resolveResultSetKey,
  shouldRenderAllRows,
} from "../lib/virtualization";
import { useDataTableRootContext } from "./data-table-context";
import { GroupHeader } from "./data-table-group";
import {
  getAlignClassName,
  getColumnSortKey,
  getGridTemplateColumns,
  getMobileListSurfaceClassName,
  getNextSorting,
  getTableSurfaceClassName,
} from "./data-table-helpers";
import { Skeleton } from "./data-table-skeleton";

/** Generated table renderer for configured DataTable instances. */
export const GeneratedTable = <TRow, TSort extends string>({
  instance,
  className,
}: {
  instance: DataTableInstance<TRow, TSort>;
  className?: string | undefined;
}) => {
  const isDesktopViewport = useMediaQuery("(min-width: 768px)");

  if (instance.error) return null;
  const renderPlan = resolveGeneratedTableRenderPlan({
    hasError: instance.error !== null && instance.error !== undefined,
    isInitialLoading: instance.isInitialLoading,
    hasMobileRow: Boolean(instance.mobileRow),
    virtualized: instance.virtualization?.enabled === true,
    isDesktopViewport,
  });

  if (renderPlan.kind === "none") return null;
  if (renderPlan.kind === "skeleton") {
    return <Skeleton className={className} />;
  }

  const gridTemplateColumns = getGridTemplateColumns(instance.columns);

  if (renderPlan.kind === "responsive") {
    return (
      <>
        {renderPlan.mobile === "virtualized-mobile" ? (
          <VirtualizedMobileList
            instance={instance}
            className={className}
            loadMoreEnabled={renderPlan.mobileLoadMoreEnabled}
          />
        ) : (
          <GeneratedMobileList instance={instance} className={className} />
        )}
        {renderPlan.desktop === "virtualized-desktop" ? (
          <VirtualizedDesktopTable
            instance={instance}
            className={cn("hidden md:block", className)}
            gridTemplateColumns={gridTemplateColumns}
            loadMoreEnabled={renderPlan.desktopLoadMoreEnabled}
          />
        ) : (
          <GeneratedDesktopTable
            instance={instance}
            className={cn("hidden md:block", className)}
            gridTemplateColumns={gridTemplateColumns}
          />
        )}
      </>
    );
  }

  return renderPlan.desktop === "virtualized-desktop" ? (
    <VirtualizedDesktopTable
      instance={instance}
      className={className}
      gridTemplateColumns={gridTemplateColumns}
    />
  ) : (
    <GeneratedDesktopTable
      instance={instance}
      className={className}
      gridTemplateColumns={gridTemplateColumns}
    />
  );
};

const GeneratedDesktopTable = <TRow, TSort extends string>({
  instance,
  className,
  gridTemplateColumns,
}: {
  instance: DataTableInstance<TRow, TSort>;
  className?: string | undefined;
  gridTemplateColumns: string;
}) => {
  const { variant } = useDataTableRootContext();
  const { flatItems, grouping } = useDataTableFlatItems(instance);
  const isPresentationList = instance.showHeader === false;
  if (flatItems.length === 0) return null;

  return (
    <div
      data-slot="data-table-generated"
      {...(isPresentationList
        ? {}
        : { role: "table" as const, "aria-label": instance.name })}
      className={cn(getTableSurfaceClassName(variant), className)}
    >
      <div className="overflow-x-auto">
        {instance.showHeader !== false ? (
          <GeneratedHeaderRow
            instance={instance}
            gridTemplateColumns={gridTemplateColumns}
          />
        ) : null}
        <div role={isPresentationList ? undefined : "rowgroup"}>
          {flatItems.map((item, itemIndex) =>
            item.type === "group" ? (
              <GeneratedGroupHeader
                key={item.key}
                item={item}
                instance={instance}
                grouping={grouping}
              />
            ) : (
              <GeneratedRow
                key={item.key}
                row={item.row}
                rowIndex={itemIndex}
                instance={instance}
                gridTemplateColumns={gridTemplateColumns}
                isPresentationList={isPresentationList}
              />
            ),
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Virtualized desktop table. Renders the flattened model through TanStack
 * Virtual, mounting only the visible window plus overscan.
 *
 * The scroll element is resolved to React state by `useVirtualizedScroll` (not a
 * plain ref) so the virtualizer re-observes it the moment it attaches — see that
 * hook for the bug this prevents. `scrollMargin` accounts for the header row
 * rendered above the rowgroup; each virtual item is positioned at
 * `start - scrollMargin`. SSR/test-safe: the hook is always called (gated by
 * `enabled`), and when no scroll element exists at all we render every loaded
 * row deterministically (`shouldRenderAllRows`). The measurement cache + scroll
 * reset only when `resultSetKey` changes; appending a page keeps both intact.
 */
const VirtualizedDesktopTable = <TRow, TSort extends string>({
  instance,
  className,
  gridTemplateColumns,
  loadMoreEnabled = true,
}: {
  instance: DataTableInstance<TRow, TSort>;
  className?: string | undefined;
  gridTemplateColumns: string;
  loadMoreEnabled?: boolean | undefined;
}) => {
  const { variant } = useDataTableRootContext();
  const config = instance.virtualization;
  const { flatItems, grouping } = useDataTableFlatItems(instance);
  const hasFlatItems = flatItems.length > 0;
  const isPresentationList = instance.showHeader === false;

  const externalScrollRef = config?.scrollContainerRef;
  const resultSetKey = resolveResultSetKey(config?.resultSetKey);
  const { internalScrollRef, rowGroupRef, scrollElement, scrollMargin } =
    useVirtualizedScroll({ externalRef: externalScrollRef, resultSetKey });
  const getScrollElement = useCallback(() => scrollElement, [scrollElement]);

  const estimateRowHeight =
    config?.estimateRowHeight ?? DEFAULT_ESTIMATE_ROW_HEIGHT;
  const estimateGroupHeaderHeight =
    config?.estimateGroupHeaderHeight ?? DEFAULT_ESTIMATE_GROUP_HEADER_HEIGHT;
  const overscan = config?.overscan ?? DEFAULT_VIRTUALIZATION_OVERSCAN;

  const virtualizer = useVirtualizer<HTMLElement, HTMLElement>({
    count: flatItems.length,
    getScrollElement,
    estimateSize: (index) =>
      flatItems[index]?.type === "group"
        ? estimateGroupHeaderHeight
        : estimateRowHeight,
    overscan,
    scrollMargin,
    enabled: config?.enabled === true,
    getItemKey: (index) => getFlatItemKey(flatItems, index),
  });

  // Reset measurement cache + scroll only when the result set actually changes.
  const previousResultSetKey = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (hasResultSetChanged(previousResultSetKey.current, resultSetKey)) {
      virtualizer.scrollToOffset(0);
      virtualizer.measure();
    }
    previousResultSetKey.current = resultSetKey;
  }, [resultSetKey, virtualizer]);

  const virtualItems = virtualizer.getVirtualItems();

  // Render every loaded row only when there is genuinely no scroll element
  // (SSR/tests/first paint). Once an element is resolved we trust the
  // virtualizer's window, even if it is transiently empty for one pass.
  const renderAll = shouldRenderAllRows({
    hasScrollElement: scrollElement !== null,
    itemCount: flatItems.length,
  });

  // Surface the load-more signal as the window nears the end of loaded rows.
  const lastVisibleIndex = resolveLastVisibleIndex({
    renderAll,
    itemCount: flatItems.length,
    lastVirtualIndex: virtualItems[virtualItems.length - 1]?.index,
  });
  const onApproachingEnd = config?.onApproachingEnd;
  useEffect(() => {
    if (!loadMoreEnabled) return;
    if (!onApproachingEnd) return;
    if (
      isApproachingEnd({
        lastVisibleIndex,
        itemCount: flatItems.length,
        hasMore: config?.hasMore === true,
        threshold: config?.loadMoreThreshold,
      })
    ) {
      onApproachingEnd();
    }
  }, [
    lastVisibleIndex,
    flatItems.length,
    config?.hasMore,
    config?.loadMoreThreshold,
    loadMoreEnabled,
    onApproachingEnd,
  ]);

  if (!hasFlatItems) return null;

  return (
    <div
      data-slot="data-table-generated"
      data-virtualized="true"
      {...(isPresentationList
        ? {}
        : { role: "table" as const, "aria-label": instance.name })}
      className={cn(getTableSurfaceClassName(variant), className)}
    >
      <div
        ref={externalScrollRef ? undefined : internalScrollRef}
        data-slot="data-table-scroll-container"
        className={cn(externalScrollRef ? "" : "max-h-full overflow-auto")}
      >
        {instance.showHeader !== false ? (
          <GeneratedHeaderRow
            instance={instance}
            gridTemplateColumns={gridTemplateColumns}
          />
        ) : null}
        <div
          ref={rowGroupRef}
          role={isPresentationList ? undefined : "rowgroup"}
          className="relative w-full"
          style={
            renderAll
              ? undefined
              : { height: `${virtualizer.getTotalSize()}px` }
          }
        >
          {renderAll
            ? flatItems.map((item, itemIndex) =>
                item.type === "group" ? (
                  <GeneratedGroupHeader
                    key={item.key}
                    item={item}
                    instance={instance}
                    grouping={grouping}
                  />
                ) : (
                  <GeneratedRow
                    key={item.key}
                    row={item.row}
                    rowIndex={itemIndex}
                    instance={instance}
                    gridTemplateColumns={gridTemplateColumns}
                    isPresentationList={isPresentationList}
                  />
                ),
              )
            : virtualItems.map((virtualItem) => {
                const item = flatItems[virtualItem.index];
                if (!item) return null;
                const start = virtualItem.start - scrollMargin;
                if (item.type === "group") {
                  return (
                    <VirtualGroupHeader
                      key={virtualItem.key}
                      item={item}
                      instance={instance}
                      grouping={grouping}
                      start={start}
                      measureElement={virtualizer.measureElement}
                      index={virtualItem.index}
                    />
                  );
                }
                return (
                  <VirtualRow
                    key={virtualItem.key}
                    row={item.row}
                    rowIndex={virtualItem.index}
                    instance={instance}
                    gridTemplateColumns={gridTemplateColumns}
                    start={start}
                    measureElement={virtualizer.measureElement}
                    isPresentationList={isPresentationList}
                  />
                );
              })}
        </div>
      </div>
    </div>
  );
};

const GeneratedHeaderRow = <TRow, TSort extends string>({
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

const GeneratedMobileList = <TRow, TSort extends string>({
  instance,
  className,
}: {
  instance: DataTableInstance<TRow, TSort>;
  className?: string | undefined;
}) => {
  const { variant } = useDataTableRootContext();
  const { flatItems, grouping } = useDataTableFlatItems(instance);
  if (flatItems.length === 0) return null;

  return (
    <div
      data-slot="data-table-mobile-list"
      role="list"
      aria-label={instance.name}
      className={cn(
        "md:hidden",
        getMobileListSurfaceClassName(variant),
        className,
      )}
    >
      {flatItems.map((item, itemIndex) =>
        item.type === "group" ? (
          <GeneratedGroupHeader
            key={item.key}
            item={item}
            instance={instance}
            grouping={grouping}
          />
        ) : (
          <GeneratedMobileRow
            key={item.key}
            row={item.row}
            rowIndex={itemIndex}
            instance={instance}
          />
        ),
      )}
    </div>
  );
};

/**
 * Virtualized mobile list. Same scroll-element-as-state + scroll-margin +
 * render-all-fallback behavior as the desktop variant (see
 * `VirtualizedDesktopTable` / `useVirtualizedScroll`), rendering the mobile row
 * override instead of grid rows.
 */
const VirtualizedMobileList = <TRow, TSort extends string>({
  instance,
  className,
  loadMoreEnabled = true,
}: {
  instance: DataTableInstance<TRow, TSort>;
  className?: string | undefined;
  loadMoreEnabled?: boolean | undefined;
}) => {
  const { variant } = useDataTableRootContext();
  const config = instance.virtualization;
  const { flatItems, grouping } = useDataTableFlatItems(instance);
  const hasFlatItems = flatItems.length > 0;

  const externalScrollRef = config?.scrollContainerRef;
  const resultSetKey = resolveResultSetKey(config?.resultSetKey);
  const { internalScrollRef, rowGroupRef, scrollElement, scrollMargin } =
    useVirtualizedScroll({ externalRef: externalScrollRef, resultSetKey });
  const getScrollElement = useCallback(() => scrollElement, [scrollElement]);

  const estimateRowHeight =
    config?.estimateRowHeight ?? DEFAULT_ESTIMATE_ROW_HEIGHT;
  const estimateGroupHeaderHeight =
    config?.estimateGroupHeaderHeight ?? DEFAULT_ESTIMATE_GROUP_HEADER_HEIGHT;
  const overscan = config?.overscan ?? DEFAULT_VIRTUALIZATION_OVERSCAN;

  const virtualizer = useVirtualizer<HTMLElement, HTMLElement>({
    count: flatItems.length,
    getScrollElement,
    estimateSize: (index) =>
      flatItems[index]?.type === "group"
        ? estimateGroupHeaderHeight
        : estimateRowHeight,
    overscan,
    scrollMargin,
    enabled: config?.enabled === true,
    getItemKey: (index) => getFlatItemKey(flatItems, index),
  });

  const previousResultSetKey = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (hasResultSetChanged(previousResultSetKey.current, resultSetKey)) {
      virtualizer.scrollToOffset(0);
      virtualizer.measure();
    }
    previousResultSetKey.current = resultSetKey;
  }, [resultSetKey, virtualizer]);

  const virtualItems = virtualizer.getVirtualItems();
  const renderAll = shouldRenderAllRows({
    hasScrollElement: scrollElement !== null,
    itemCount: flatItems.length,
  });

  const lastVisibleIndex = resolveLastVisibleIndex({
    renderAll,
    itemCount: flatItems.length,
    lastVirtualIndex: virtualItems[virtualItems.length - 1]?.index,
  });
  const onApproachingEnd = config?.onApproachingEnd;
  useEffect(() => {
    if (!loadMoreEnabled) return;
    if (!onApproachingEnd) return;
    if (
      isApproachingEnd({
        lastVisibleIndex,
        itemCount: flatItems.length,
        hasMore: config?.hasMore === true,
        threshold: config?.loadMoreThreshold,
      })
    ) {
      onApproachingEnd();
    }
  }, [
    lastVisibleIndex,
    flatItems.length,
    config?.hasMore,
    config?.loadMoreThreshold,
    loadMoreEnabled,
    onApproachingEnd,
  ]);

  if (!hasFlatItems) return null;

  return (
    <div
      data-slot="data-table-mobile-list"
      data-virtualized="true"
      role="list"
      aria-label={instance.name}
      className={cn(
        "md:hidden",
        getMobileListSurfaceClassName(variant),
        className,
      )}
    >
      <div
        ref={externalScrollRef ? undefined : internalScrollRef}
        data-slot="data-table-scroll-container"
        className={cn(externalScrollRef ? "" : "max-h-full overflow-auto")}
      >
        <div
          ref={rowGroupRef}
          className="relative w-full"
          style={
            renderAll
              ? undefined
              : { height: `${virtualizer.getTotalSize()}px` }
          }
        >
          {renderAll
            ? flatItems.map((item, itemIndex) =>
                item.type === "group" ? (
                  <GeneratedGroupHeader
                    key={item.key}
                    item={item}
                    instance={instance}
                    grouping={grouping}
                  />
                ) : (
                  <GeneratedMobileRow
                    key={item.key}
                    row={item.row}
                    rowIndex={itemIndex}
                    instance={instance}
                  />
                ),
              )
            : virtualItems.map((virtualItem) => {
                const item = flatItems[virtualItem.index];
                if (!item) return null;
                const start = virtualItem.start - scrollMargin;
                if (item.type === "group") {
                  return (
                    <VirtualGroupHeader
                      key={virtualItem.key}
                      item={item}
                      instance={instance}
                      grouping={grouping}
                      start={start}
                      measureElement={virtualizer.measureElement}
                      index={virtualItem.index}
                    />
                  );
                }
                return (
                  <VirtualMobileRow
                    key={virtualItem.key}
                    row={item.row}
                    rowIndex={virtualItem.index}
                    instance={instance}
                    start={start}
                    measureElement={virtualizer.measureElement}
                  />
                );
              })}
        </div>
      </div>
    </div>
  );
};

const GeneratedMobileRow = <TRow, TSort extends string>({
  row,
  rowIndex,
  instance,
}: {
  row: TRow;
  rowIndex: number;
  instance: DataTableInstance<TRow, TSort>;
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
      role="listitem"
      data-slot="data-table-mobile-row"
      className={cn(
        "block border-b border-border-1 bg-white px-4 py-5 text-foreground transition-colors last:border-b-0 hover:bg-hover dark:bg-surface",
        variant === "full" && "bg-transparent dark:bg-transparent",
        instance.mobileRowClassName,
        className,
      )}
      style={style}
    >
      {instance.mobileRow?.({ row, rowIndex })}
    </Component>
  );
};

const VirtualMobileRow = <TRow, TSort extends string>({
  row,
  rowIndex,
  instance,
  start,
  measureElement,
}: {
  row: TRow;
  rowIndex: number;
  instance: DataTableInstance<TRow, TSort>;
  start: number;
  measureElement: (node: HTMLElement | null) => void;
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
      role="listitem"
      data-slot="data-table-mobile-row"
      data-index={rowIndex}
      className={cn(
        "block border-b border-border-1 bg-white px-4 py-5 text-foreground transition-colors hover:bg-hover dark:bg-surface",
        variant === "full" && "bg-transparent dark:bg-transparent",
        instance.mobileRowClassName,
        className,
      )}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        transform: `translateY(${start}px)`,
        ...style,
      }}
    >
      {instance.mobileRow?.({ row, rowIndex })}
    </Component>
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

const GeneratedRow = <TRow, TSort extends string>({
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

/**
 * Absolutely-positioned row for the virtualized desktop path. Mirrors
 * `GeneratedRow` markup/classes and adds the transform, `data-index`, and the
 * `measureElement` ref so TanStack Virtual can measure variable row heights.
 */
const VirtualRow = <TRow, TSort extends string>({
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
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        transform: `translateY(${start}px)`,
        gridTemplateColumns,
        ...style,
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

/** Shared cell renderer for static and virtualized desktop rows. */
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

type GroupFlatItem = Extract<DataTableFlatItem<unknown>, { type: "group" }>;

/**
 * Resolves a group header's content from the instance grouping config. Returns
 * either the consumer's `renderGroupHeader` output or the default `GroupHeader`
 * built from `DataTableGroupMeta`. Collapse/keyboard/a11y are wired here so both
 * paths drive the same toggle. Domain-neutral: labels, tone, icon, action, and
 * count all come from the config — DataTable knows no statuses. Not a hook (no
 * React state); a pure render helper invoked by the group-header components.
 */
const renderGroupHeaderContent = <TRow, TSort extends string>(
  item: GroupFlatItem,
  instance: DataTableInstance<TRow, TSort>,
  grouping: DataTableGroupingState,
): React.ReactNode => {
  const config = instance.grouping;
  if (!config) return null;

  const label = config.getGroupLabel(item.groupKey);
  const meta = config.getGroupMeta?.(item.groupKey) ?? {};
  const count = meta.count ?? item.count;
  const toggle = () => grouping.toggle(item.groupKey);

  if (config.renderGroupHeader) {
    return config.renderGroupHeader({
      groupKey: item.groupKey,
      label,
      meta: { ...meta, count },
      isExpanded: item.isExpanded,
      collapsible: grouping.collapsible,
      toggle,
    });
  }

  return (
    <GroupHeader
      title={label}
      count={count}
      tone={meta.tone}
      icon={meta.icon}
      action={meta.action}
      collapsible={grouping.collapsible}
      isExpanded={item.isExpanded}
      onToggle={toggle}
      ariaLabel={buildGroupAccessibleLabel(label, count)}
    />
  );
};

/** Static group header rendered inside the rowgroup (non-virtualized paths). */
const GeneratedGroupHeader = <TRow, TSort extends string>({
  item,
  instance,
  grouping,
}: {
  item: GroupFlatItem;
  instance: DataTableInstance<TRow, TSort>;
  grouping: DataTableGroupingState;
}) => {
  const content = renderGroupHeaderContent(item, instance, grouping);

  // Presentation wrapper: the group header is a sectioning control, not a grid
  // row with cells. The interactive semantics (toggle, aria-expanded, label)
  // live on the inner button rendered by `GroupHeader`.
  return (
    <div
      role="presentation"
      data-slot="data-table-group-row"
      data-group-key={item.groupKey}
    >
      {content}
    </div>
  );
};

/**
 * Absolutely-positioned group header for the virtualized paths. Mirrors
 * `VirtualRow` positioning (transform + `measureElement`) so a group header's
 * real height is measured alongside the rows it precedes.
 */
const VirtualGroupHeader = <TRow, TSort extends string>({
  item,
  instance,
  grouping,
  start,
  measureElement,
  index,
}: {
  item: GroupFlatItem;
  instance: DataTableInstance<TRow, TSort>;
  grouping: DataTableGroupingState;
  start: number;
  measureElement: (node: HTMLElement | null) => void;
  index: number;
}) => {
  const content = renderGroupHeaderContent(item, instance, grouping);

  // Presentation wrapper (see GeneratedGroupHeader): semantics live on the
  // inner button; this element only positions and measures the header.
  return (
    <div
      ref={measureElement}
      role="presentation"
      data-slot="data-table-group-row"
      data-group-key={item.groupKey}
      data-index={index}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        transform: `translateY(${start}px)`,
      }}
    >
      {content}
    </div>
  );
};
