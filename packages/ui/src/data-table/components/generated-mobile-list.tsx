import { cn } from "../../lib/utils";
import { useDataTableFlatItems } from "../hooks/use-data-table-flat-items";
import { useGeneratedTableVirtualizer } from "../hooks/use-generated-table-virtualizer";
import type { DataTableInstance } from "../lib/types";
import { getVirtualRowGroupStyle } from "../lib/virtual-rowgroup-style";
import { getVirtualScrollContainerClassName } from "../lib/virtual-scroll-class";
import { useDataTableRootContext } from "./data-table-context";
import { getMobileListSurfaceClassName } from "./data-table-helpers";
import {
  GeneratedGroupHeader,
  VirtualGroupHeader,
} from "./generated-group-row";
import { GeneratedMobileRow, VirtualMobileRow } from "./generated-mobile-row";

export const GeneratedMobileList = <TRow, TSort extends string>({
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

export const VirtualizedMobileList = <TRow, TSort extends string>({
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
        className={getVirtualScrollContainerClassName({
          hasExternalScrollRef: Boolean(externalScrollRef),
        })}
      >
        <div
          ref={rowGroupRef}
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
