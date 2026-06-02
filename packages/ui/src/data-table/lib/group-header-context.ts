import type { DataTableGroupingState } from "../hooks/use-data-table-grouping";
import type { DataTableGroupHeaderContext, DataTableGrouping } from "./types";
import type { DataTableFlatItem } from "./virtualization";

type GroupFlatItem = Extract<DataTableFlatItem<unknown>, { type: "group" }>;

export const resolveGroupHeaderContext = <TRow>({
  item,
  config,
  grouping,
}: {
  item: GroupFlatItem;
  config: DataTableGrouping<TRow> | undefined;
  grouping: DataTableGroupingState;
}): DataTableGroupHeaderContext | null => {
  if (!config) return null;

  const label = config.getGroupLabel(item.groupKey);
  const meta = config.getGroupMeta?.(item.groupKey) ?? {};
  const count = meta.count ?? item.count;

  return {
    groupKey: item.groupKey,
    label,
    meta: { ...meta, count },
    isExpanded: item.isExpanded,
    collapsible: grouping.collapsible,
    toggle: () => grouping.toggle(item.groupKey),
  };
};
