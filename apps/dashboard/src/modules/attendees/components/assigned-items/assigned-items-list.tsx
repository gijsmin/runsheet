import { useState } from "react";
import { AssignedItemExpandedEditor } from "@/modules/attendees/components/assigned-items/assigned-item-expanded-editor";
import {
  AssignedItemGroupRowView,
  type AssignedItemRowDensity,
} from "@/modules/attendees/components/assigned-items/assigned-item-group-row";
import { AssignedItemDetailsSheet } from "@/modules/attendees/components/assigned-items/assigned-item-sheets";
import { RemoveAllAllocationsDialog } from "@/modules/attendees/components/assigned-items/remove-all-allocations-dialog";
import { getRemovableCounts } from "@/modules/attendees/lib/assigned-items-presentation";
import type {
  AssignedItemGroupRow,
  AssignedItemsCapabilities,
} from "@/modules/attendees/lib/assigned-items-types";

/** Currently expanded-and-focused allocation (set by a chip click). */
export type AllocationFocus = {
  rowKey: string;
  contextKey: string;
  nonce: number;
};

/**
 * Item-first grouped list shared by the Items tab and the Overview preview: each
 * group renders a collapsed row that expands into the inline allocation editor,
 * and the row's ⓘ opens the details sheet. The list owns its own expansion /
 * focus / details state, so callers only pass the rows plus the save/remove
 * callbacks. Quantity edits and removals reuse the existing `assignItem` /
 * `removeAssignedItem` mutations via those callbacks.
 */
export const AssignedItemsList = ({
  rows,
  timezone,
  capabilities,
  density,
  canManage,
  onSaveAllocations,
  onRemoveAll,
  onViewActivity,
  onDownload,
  className = "border-border-1 border-t",
}: {
  rows: readonly AssignedItemGroupRow[];
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  density: AssignedItemRowDensity;
  canManage: boolean;
  onSaveAllocations: (
    row: AssignedItemGroupRow,
    desired: ReadonlyMap<string, number>,
  ) => Promise<boolean>;
  onRemoveAll: (row: AssignedItemGroupRow) => Promise<boolean>;
  onViewActivity?: ((row: AssignedItemGroupRow) => void) | undefined;
  onDownload?: ((row: AssignedItemGroupRow) => void) | undefined;
  /** Outer wrapper classes; the Overview card passes "" to skip the top border. */
  className?: string | undefined;
}) => {
  const [expandedKeys, setExpandedKeys] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const [focus, setFocus] = useState<AllocationFocus | null>(null);
  const [detailsGroup, setDetailsGroup] = useState<AssignedItemGroupRow | null>(
    null,
  );
  const [menuRemoveTarget, setMenuRemoveTarget] =
    useState<AssignedItemGroupRow | null>(null);
  const [menuRemoving, setMenuRemoving] = useState(false);
  const menuCounts = menuRemoveTarget
    ? getRemovableCounts(menuRemoveTarget)
    : null;

  const toggleGroup = (row: AssignedItemGroupRow) => {
    setExpandedKeys((current) => {
      const next = new Set(current);
      if (next.has(row.key)) next.delete(row.key);
      else next.add(row.key);
      return next;
    });
  };

  const focusChip = (row: AssignedItemGroupRow, contextId: string) => {
    setExpandedKeys((current) => new Set(current).add(row.key));
    setFocus((current) => ({
      rowKey: row.key,
      contextKey: contextId,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  };

  return (
    <div className={className}>
      {rows.map((row) => {
        const expanded = expandedKeys.has(row.key);
        const removable = canManage && getRemovableCounts(row).removable > 0;
        return (
          <div key={row.key} data-assigned-item-group={row.key}>
            <AssignedItemGroupRowView
              row={row}
              timezone={timezone}
              capabilities={capabilities}
              density={density}
              expanded={expanded}
              canManage={canManage}
              onToggle={() => toggleGroup(row)}
              onChipClick={(contextId) => focusChip(row, contextId)}
              onOpenDetails={() => setDetailsGroup(row)}
              onViewActivity={
                onViewActivity ? () => onViewActivity(row) : undefined
              }
              onDownload={onDownload ? () => onDownload(row) : undefined}
              onRemoveUnissued={
                removable ? () => setMenuRemoveTarget(row) : undefined
              }
            />
            {expanded ? (
              <AssignedItemExpandedEditor
                row={row}
                timezone={timezone}
                capabilities={capabilities}
                density={density}
                canManage={canManage}
                focusContextKey={
                  focus?.rowKey === row.key ? focus.contextKey : null
                }
                focusNonce={focus?.rowKey === row.key ? focus.nonce : undefined}
                onSave={(desired) => onSaveAllocations(row, desired)}
                onRemoveAll={() => onRemoveAll(row)}
                onClose={() => toggleGroup(row)}
              />
            ) : null}
          </div>
        );
      })}

      {menuRemoveTarget && menuCounts ? (
        <RemoveAllAllocationsDialog
          open
          onOpenChange={(open) => {
            if (!open) setMenuRemoveTarget(null);
          }}
          itemName={menuRemoveTarget.item.name}
          removable={menuCounts.removable}
          issued={menuCounts.issued}
          confirming={menuRemoving}
          onConfirm={() => {
            const target = menuRemoveTarget;
            setMenuRemoving(true);
            void onRemoveAll(target).then((ok) => {
              setMenuRemoving(false);
              if (ok) setMenuRemoveTarget(null);
            });
          }}
        />
      ) : null}

      <AssignedItemDetailsSheet
        group={detailsGroup}
        open={detailsGroup !== null}
        onOpenChange={(next) => {
          if (!next) setDetailsGroup(null);
        }}
        timezone={timezone}
      />
    </div>
  );
};
