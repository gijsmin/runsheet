import { useMemo, useState } from "react";
import { groupAssignedItemsForItems } from "@/modules/attendees/lib/attendee-detail-overview-groups";
import { AssignedItemRow } from "./attendee-assigned-item-row";
import { AssignedItemsDateGroupHeader } from "./attendee-assigned-items-group-header";
import { Surface } from "./attendee-detail-page-blocks";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";

/**
 * Items-tab list grouped by the date each item applies to (date groups sorted by
 * start + a trailing General group). Each per-date row is the existing
 * `AssignedItemRow` fed a single-allocation projection of its parent group, so
 * click-to-expand edits just that date and the row menu offers per-date +
 * all-dates actions. Owns the one-row-open-at-a-time expand state across groups.
 */
export const AttendeeItemsGroupedList = ({
  groups,
  itemEditing,
}: {
  /** Filtered item-first groups; re-pivoted to date-first here. */
  groups: readonly AssignedItemGroup[];
  itemEditing?: AttendeeDetailItemEditing | undefined;
}) => {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const dateGroups = useMemo(
    () => groupAssignedItemsForItems(groups),
    [groups],
  );

  return (
    <div className="flex flex-col gap-3.5">
      {dateGroups.map((group) => (
        <div key={group.id} className="w-full min-w-0">
          <AssignedItemsDateGroupHeader
            kind={group.kind}
            label={group.kind === "date" ? group.label : undefined}
            isShowDay={group.kind === "date" ? group.isShowDay : undefined}
            count={group.rows.length}
          />
          <Surface>
            {group.rows.map((row) => (
              <AssignedItemRow
                key={row.rowKey}
                group={row.dateGroup}
                fullGroup={row.fullGroup}
                dateLabel={row.dateLabel}
                editing={itemEditing}
                expanded={expandedKey === row.dateGroup.groupKey}
                onToggleExpand={() =>
                  setExpandedKey((key) =>
                    key === row.dateGroup.groupKey
                      ? null
                      : row.dateGroup.groupKey,
                  )
                }
              />
            ))}
          </Surface>
        </div>
      ))}
    </div>
  );
};
