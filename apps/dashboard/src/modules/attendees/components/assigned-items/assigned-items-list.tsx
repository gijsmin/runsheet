import { useState } from "react";
import { AssignedItemExpandedEditor } from "@/modules/attendees/components/assigned-items/assigned-item-expanded-editor";
import {
  AssignedItemGroupRowView,
  type AssignedItemRowDensity,
} from "@/modules/attendees/components/assigned-items/assigned-item-group-row";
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
 * Item-first grouped list: each group renders a collapsed row that expands into
 * the inline allocation editor. Quantity edits and removals reuse the existing
 * `assignItem` / `removeAssignedItem` mutations via the parent callbacks.
 */
export const AssignedItemsList = ({
  rows,
  timezone,
  capabilities,
  density,
  canManage,
  expandedKeys,
  focus,
  onToggleGroup,
  onChipClick,
  onOpenDetails,
  onViewActivity,
  onSaveAllocations,
  onRemoveAll,
}: {
  rows: readonly AssignedItemGroupRow[];
  timezone: string;
  capabilities: AssignedItemsCapabilities;
  density: AssignedItemRowDensity;
  canManage: boolean;
  expandedKeys: ReadonlySet<string>;
  focus: AllocationFocus | null;
  onToggleGroup: (row: AssignedItemGroupRow) => void;
  onChipClick: (row: AssignedItemGroupRow, contextId: string) => void;
  onOpenDetails: (row: AssignedItemGroupRow) => void;
  onViewActivity?: ((row: AssignedItemGroupRow) => void) | undefined;
  onSaveAllocations: (
    row: AssignedItemGroupRow,
    desired: ReadonlyMap<string, number>,
  ) => Promise<boolean>;
  onRemoveAll: (row: AssignedItemGroupRow) => Promise<boolean>;
}) => {
  const [menuRemoveTarget, setMenuRemoveTarget] =
    useState<AssignedItemGroupRow | null>(null);
  const [menuRemoving, setMenuRemoving] = useState(false);
  const menuCounts = menuRemoveTarget
    ? getRemovableCounts(menuRemoveTarget)
    : null;

  return (
    <div className="border-border-1 border-t">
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
              onToggle={() => onToggleGroup(row)}
              onChipClick={(contextId) => onChipClick(row, contextId)}
              onOpenDetails={() => onOpenDetails(row)}
              onViewActivity={
                onViewActivity ? () => onViewActivity(row) : undefined
              }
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
                onClose={() => onToggleGroup(row)}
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
    </div>
  );
};
