import { cn } from "../../lib/utils";
import { useDataTableFlatItems } from "../hooks/use-data-table-flat-items";
import { useGeneratedTableVirtualizer } from "../hooks/use-generated-table-virtualizer";
import type { DataTableInstance } from "../lib/types";
import { getVirtualRowGroupStyle } from "../lib/virtual-rowgroup-style";
import { getVirtualScrollContainerClassName } from "../lib/virtual-scroll-class";
import { useDataTableRootContext } from "./data-table-context";
import { getTableSurfaceClassName } from "./data-table-helpers";
import {
  GeneratedHeaderRow,
  GeneratedRow,
  VirtualRow,
} from "./generated-desktop-row";
import {
  GeneratedGroupHeader,
  VirtualGroupHeader,
} from "./generated-group-row";

export const GeneratedDesktopTable = <TRow, TSort extends string>({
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
 */
export const VirtualizedDesktopTable = <TRow, TSort extends string>({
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
        className={getVirtualScrollContainerClassName({
          hasExternalScrollRef: Boolean(externalScrollRef),
        })}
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
          style={getVirtualRowGroupStyle({
            renderAll,
            totalSize: virtualizer.getTotalSize(),
          })}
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
