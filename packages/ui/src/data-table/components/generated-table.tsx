import { useMediaQuery } from "../../hooks/use-media-query";
import { cn } from "../../lib/utils";
import { useDataTableFlatItems } from "../hooks/use-data-table-flat-items";
import { useGeneratedTableVirtualizer } from "../hooks/use-generated-table-virtualizer";
import { resolveGeneratedTableRenderPlan } from "../lib/render-plan";
import type { DataTableInstance } from "../lib/types";
import { useDataTableRootContext } from "./data-table-context";
import {
  getGridTemplateColumns,
  getMobileListSurfaceClassName,
  getTableSurfaceClassName,
} from "./data-table-helpers";
import { Skeleton } from "./data-table-skeleton";
import {
  GeneratedHeaderRow,
  GeneratedRow,
  VirtualRow,
} from "./generated-desktop-row";
import {
  GeneratedGroupHeader,
  VirtualGroupHeader,
} from "./generated-group-row";
import { GeneratedMobileRow, VirtualMobileRow } from "./generated-mobile-row";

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
  const isPresentationList = instance.showHeader === false;
  const {
    flatItems,
    grouping,
    hasFlatItems,
    externalScrollRef,
    internalScrollRef,
    rowGroupRef,
    renderAll,
    scrollMargin,
    virtualizer,
    virtualItems,
  } = useGeneratedTableVirtualizer({ instance, loadMoreEnabled });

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
  const {
    flatItems,
    grouping,
    hasFlatItems,
    externalScrollRef,
    internalScrollRef,
    rowGroupRef,
    renderAll,
    scrollMargin,
    virtualizer,
    virtualItems,
  } = useGeneratedTableVirtualizer({ instance, loadMoreEnabled });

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
