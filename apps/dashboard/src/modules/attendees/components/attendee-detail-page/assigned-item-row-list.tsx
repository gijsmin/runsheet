import type { ReactNode } from "react";
import { useState } from "react";
import { AssignedItemRow } from "./attendee-assigned-item-row";
import { Surface } from "./attendee-detail-page-blocks";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";

/**
 * Surface + grouped item rows with one-at-a-time expand state. Shared by the
 * Overview (capped) and Items (filtered) panels so both get identical row
 * behavior — the expand/quick-edit logic lives once. `footer` slots the
 * Overview's "View all items" link inside the surface.
 */
export const AssignedItemRowList = ({
  groups,
  itemEditing,
  showAllAllocations = false,
  footer,
}: {
  groups: readonly AssignedItemGroup[];
  itemEditing?: AttendeeDetailItemEditing | undefined;
  /** Items tab shows every allocation chip; overview caps them. */
  showAllAllocations?: boolean | undefined;
  footer?: ReactNode | undefined;
}) => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  return (
    <Surface>
      {groups.map((group) => (
        <AssignedItemRow
          key={group.groupKey}
          group={group}
          editing={itemEditing}
          showAllAllocations={showAllAllocations}
          expanded={expandedKey === group.groupKey}
          onToggleExpand={() =>
            setExpandedKey((key) =>
              key === group.groupKey ? null : group.groupKey,
            )
          }
        />
      ))}
      {footer}
    </Surface>
  );
};
