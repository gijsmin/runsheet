import type { DataTableFlatItem } from "./virtualization";

export const resolveVirtualEstimateSize =
  <TRow>({
    flatItems,
    estimateRowHeight,
    estimateGroupHeaderHeight,
  }: {
    flatItems: readonly DataTableFlatItem<TRow>[];
    estimateRowHeight: number;
    estimateGroupHeaderHeight: number;
  }) =>
  (index: number): number =>
    flatItems[index]?.type === "group"
      ? estimateGroupHeaderHeight
      : estimateRowHeight;
