import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useMemo, useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import {
  type AttendeeOverviewItemRow,
  groupAssignedItemsForOverview,
} from "@/modules/attendees/lib/attendee-detail-overview-groups";
import { ItemStatusBadge, RowMoreRest } from "./attendee-assigned-item-row";
import { AssignedItemsDateGroupHeader } from "./attendee-assigned-items-group-header";
import { Surface } from "./attendee-detail-page-blocks";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";

/**
 * Overview "what applies, and when?" read view: assigned items grouped by the
 * event date they apply to, with a trailing `General` group for not-date-specific
 * items. Rows are read-only (no expand, no allocation chips, no inline steppers);
 * the overflow menu acts on the **whole item** (Edit item → Items tab, Remove
 * item → group remove). The item-first management surface lives on the Items tab.
 */

/**
 * Item-whole overflow for an Overview row. Read-only contexts (Storybook) show the
 * inert "⋯"; with manage permission it offers Edit item (→ Items tab) and Remove
 * item (group-level remove via the shared confirm). No per-date/lifecycle actions.
 */
const OverviewItemRowActions = ({
  group,
  itemEditing,
  onManageItem,
}: {
  group: AssignedItemGroup;
  itemEditing?: AttendeeDetailItemEditing | undefined;
  onManageItem?: (() => void) | undefined;
}) => {
  const t = useTranslation();
  const [removeOpen, setRemoveOpen] = useState(false);

  if (!itemEditing) return <RowMoreRest />;
  if (!itemEditing.canManage) return null;

  const busy = itemEditing.busyGroupKey === group.groupKey;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={t("attendees.items.moreAria", { name: group.name })}
              disabled={busy}
              className="text-text-2"
            />
          }
        >
          <MoreHorizontalIcon className="size-4" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {onManageItem ? (
            <DropdownMenuItem onClick={onManageItem}>
              <PencilIcon className="size-3.5" aria-hidden="true" />
              {t("attendees.items.editItem")}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setRemoveOpen(true)}
          >
            <Trash2Icon className="size-3.5" aria-hidden="true" />
            {t("attendees.items.removeItem")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={removeOpen}
        onOpenChange={setRemoveOpen}
        tone="destructive"
        title={t("attendees.detail.page.removeItemTitle", { name: group.name })}
        description={t(
          group.totalCount === 1
            ? "attendees.detail.page.removeItemDescriptionOne"
            : "attendees.detail.page.removeItemDescriptionOther",
          { count: group.totalCount, name: group.name },
        )}
        confirmLabel={t("attendees.items.remove")}
        confirming={busy}
        onConfirm={() => {
          void itemEditing.onRemoveGroup(group);
          setRemoveOpen(false);
        }}
      />
    </>
  );
};

/** One read-only row: glyph · quantity-prefixed name · category · per-date status · item menu. */
const OverviewItemRow = ({
  row,
  itemEditing,
  onManageItem,
}: {
  row: AttendeeOverviewItemRow;
  itemEditing?: AttendeeDetailItemEditing | undefined;
  onManageItem?: (() => void) | undefined;
}) => {
  const { group } = row;
  const name = row.count > 1 ? `${row.count}× ${group.name}` : group.name;

  return (
    <div className="[&+&]:border-border-1 [&+&]:border-t">
      <div className="flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-hover">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <AssignedItemGlyph icon={group.icon} color={group.color} size={30} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-foreground">
              {name}
            </span>
            {group.category ? (
              <span className="mt-0.5 block truncate text-text-3 text-xxs">
                {group.category}
              </span>
            ) : null}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1 pt-0.5">
          <ItemStatusBadge tone={row.status} />
          <OverviewItemRowActions
            group={group}
            itemEditing={itemEditing}
            onManageItem={onManageItem}
          />
        </div>
      </div>
    </div>
  );
};

/**
 * Date-grouped assigned-items list for the Overview tab. Each group renders a
 * compact header + its own surface of rows. Empty groups never appear.
 */
export const AttendeeOverviewAssignedGroups = ({
  groups,
  itemEditing,
  onManageItem,
}: {
  /** Item-first groups from `data.assignedItems`; re-pivoted to date-first here. */
  groups: readonly AssignedItemGroup[];
  itemEditing?: AttendeeDetailItemEditing | undefined;
  /** Opens the Items-tab management flow from a row's "Edit item". */
  onManageItem?: (() => void) | undefined;
}) => {
  const overviewGroups = useMemo(
    () => groupAssignedItemsForOverview(groups),
    [groups],
  );

  return (
    <div className="flex flex-col gap-3.5">
      {overviewGroups.map((group) => (
        <div key={group.id} className="w-full min-w-0">
          <AssignedItemsDateGroupHeader
            kind={group.kind}
            label={group.kind === "date" ? group.label : undefined}
            isShowDay={group.kind === "date" ? group.isShowDay : undefined}
            count={group.rows.length}
          />
          <Surface>
            {group.rows.map((row) => (
              <OverviewItemRow
                key={row.rowKey}
                row={row}
                itemEditing={itemEditing}
                onManageItem={onManageItem}
              />
            ))}
          </Surface>
        </div>
      ))}
    </div>
  );
};
