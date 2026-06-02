import { useVirtualizer } from "@tanstack/react-virtual";
import { useCallback, useEffect, useRef } from "react";
import {
  DEFAULT_ESTIMATE_GROUP_HEADER_HEIGHT,
  DEFAULT_ESTIMATE_ROW_HEIGHT,
  DEFAULT_VIRTUALIZATION_OVERSCAN,
} from "../lib/constants";
import type { DataTableInstance } from "../lib/types";
import { resolveVirtualEstimateSize } from "../lib/virtual-estimate-size";
import {
  getFlatItemKey,
  hasResultSetChanged,
  isApproachingEnd,
  resolveLastVisibleIndex,
  resolveResultSetKey,
  shouldRenderAllRows,
} from "../lib/virtualization";
import { useDataTableFlatItems } from "./use-data-table-flat-items";
import { useVirtualizedScroll } from "./use-virtualized-scroll";

/**
 * Shared virtualized generated-table wiring for desktop and mobile surfaces.
 * Rendering stays in the caller; this hook owns scroll resolution, TanStack
 * Virtual setup, result-set resets, render-all fallback, and load-more signals.
 */
export const useGeneratedTableVirtualizer = <TRow, TSort extends string>({
  instance,
  loadMoreEnabled,
}: {
  instance: DataTableInstance<TRow, TSort>;
  loadMoreEnabled: boolean;
}) => {
  const config = instance.virtualization;
  const { flatItems, grouping } = useDataTableFlatItems(instance);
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
    estimateSize: resolveVirtualEstimateSize({
      flatItems,
      estimateRowHeight,
      estimateGroupHeaderHeight,
    }),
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

  return {
    flatItems,
    grouping,
    hasFlatItems: flatItems.length > 0,
    externalScrollRef,
    internalScrollRef,
    rowGroupRef,
    renderAll,
    scrollMargin,
    virtualizer,
    virtualItems,
  };
};
