import type * as React from "react";
import type { DataTableGroupingState } from "../hooks/use-data-table-grouping";
import { resolveGroupHeaderContext } from "../lib/group-header-context";
import { buildGroupAccessibleLabel } from "../lib/grouping";
import type { DataTableInstance } from "../lib/types";
import { buildVirtualRowStyle } from "../lib/virtual-row-style";
import type { DataTableFlatItem } from "../lib/virtualization";
import { GroupHeader } from "./data-table-group";

type GroupFlatItem = Extract<DataTableFlatItem<unknown>, { type: "group" }>;

const renderGroupHeaderContent = <TRow, TSort extends string>(
  item: GroupFlatItem,
  instance: DataTableInstance<TRow, TSort>,
  grouping: DataTableGroupingState,
): React.ReactNode => {
  const context = resolveGroupHeaderContext({
    item,
    config: instance.grouping,
    grouping,
  });
  if (!context) return null;

  if (instance.grouping?.renderGroupHeader) {
    return instance.grouping.renderGroupHeader(context);
  }

  return (
    <GroupHeader
      title={context.label}
      count={context.meta.count}
      tone={context.meta.tone}
      icon={context.meta.icon}
      action={context.meta.action}
      collapsible={context.collapsible}
      isExpanded={context.isExpanded}
      onToggle={context.toggle}
      ariaLabel={buildGroupAccessibleLabel(context.label, context.meta.count)}
    />
  );
};

/** Static group header rendered inside the rowgroup (non-virtualized paths). */
export const GeneratedGroupHeader = <TRow, TSort extends string>({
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
export const VirtualGroupHeader = <TRow, TSort extends string>({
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
      style={buildVirtualRowStyle({ start, style: undefined })}
    >
      {content}
    </div>
  );
};
