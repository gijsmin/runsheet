import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { MoreHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import {
  type GroupActionAvailability,
  getGroupActionAvailability,
} from "@/modules/attendees/lib/attendee-detail-item-edit";
import { AssignedItemAllocationChip } from "./attendee-assigned-item-allocation-chip";
import { AssignedItemQuantityEditor } from "./attendee-assigned-item-quantity-editor";
import type {
  AssignedItemAllocation,
  AssignedItemGroup,
  AttendeeDetailItemEditing,
  LifecycleTone,
} from "./attendee-detail-view-model";

/**
 * One parent item row: glyph · (name / category / date-allocation chips) ·
 * status · More menu. Read-only by default (Storybook fixtures and any surface
 * without an `editing` context render the rest-state design). With an `editing`
 * context: allocation chips become clickable (gated by `item.assign`) and open
 * an inline quantity editor for that date; the More menu carries only the
 * secondary/destructive actions (Approve/Decline/Revoke/Remove). The row holds
 * no API knowledge — it calls the injected handlers and reflects
 * `editing.busyGroupKey` for pending state.
 */

/** Overview caps the chips per row; the Items tab shows them all. */
const OVERVIEW_ALLOCATION_CHIP_CAP = 4;

const STATUS_BADGE_TONE: Record<LifecycleTone, StatusBadgeTone> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
  issued: "neutral",
};

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

const ItemStatusBadge = ({ tone }: { tone: LifecycleTone }) => (
  <StatusBadge
    label={capitalize(tone)}
    tone={STATUS_BADGE_TONE[tone]}
    dot
    className="px-2 py-0.5 text-or"
  />
);

const ROW_CLASS =
  "grid grid-cols-[30px_1fr_auto_28px] items-start gap-3 px-3.5 py-2.5 transition-colors hover:bg-gray-50 focus-within:bg-gray-50 dark:hover:bg-hover dark:focus-within:bg-hover [&+&]:border-border-1 [&+&]:border-t max-lg:grid-cols-[30px_1fr_28px] max-lg:[grid-template-areas:'ic_main_more'_'ic_end_end']";

/** The inert rest-state "⋯" affordance shown when the row is read-only. */
const RowMoreRest = () => (
  <Button
    type="button"
    aria-label="More"
    variant="ghost"
    size="icon-xs"
    className="text-text-2 max-lg:[grid-area:more]"
  >
    <MoreHorizontalIcon className="size-4" aria-hidden="true" />
  </Button>
);

const RowMenu = ({
  group,
  editing,
  availability,
  busy,
}: {
  group: AssignedItemGroup;
  editing: AttendeeDetailItemEditing;
  availability: GroupActionAvailability;
  busy: boolean;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`More actions for ${group.name}`}
          disabled={busy}
          className="text-text-2 max-lg:[grid-area:more]"
        />
      }
    >
      <MoreHorizontalIcon className="size-4" aria-hidden="true" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {availability.canApprove ? (
        <DropdownMenuItem
          onClick={() => {
            void editing.onApprove(group);
          }}
        >
          Approve
        </DropdownMenuItem>
      ) : null}
      {availability.canDecline ? (
        <DropdownMenuItem
          onClick={() => {
            void editing.onDecline(group);
          }}
        >
          Decline
        </DropdownMenuItem>
      ) : null}
      {availability.canRevoke ? (
        <DropdownMenuItem
          onClick={() => {
            void editing.onRevoke(group);
          }}
        >
          Revoke
        </DropdownMenuItem>
      ) : null}
      {availability.canRemove ? (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              void editing.onRemoveGroup(group);
            }}
          >
            Remove
          </DropdownMenuItem>
        </>
      ) : null}
    </DropdownMenuContent>
  </DropdownMenu>
);

export const AssignedItemRow = ({
  group,
  editing,
  showAllAllocations = false,
}: {
  group: AssignedItemGroup;
  editing?: AttendeeDetailItemEditing | undefined;
  /** Items tab passes `true` to show every allocation chip; overview caps them. */
  showAllAllocations?: boolean;
}) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState(0);

  const canManage = editing?.canManage ?? false;
  const busy = editing?.busyGroupKey === group.groupKey;
  const availability = editing
    ? getGroupActionAvailability(group, {
        canManage: editing.canManage,
        canApprove: editing.canApprove,
      })
    : null;

  const visible = showAllAllocations
    ? group.allocations
    : group.allocations.slice(0, OVERVIEW_ALLOCATION_CHIP_CAP);
  const moreCount = group.allocations.length - visible.length;

  const startEdit = (allocation: AssignedItemAllocation) => {
    setDraft(allocation.count);
    setEditingKey(allocation.allocationKey);
  };
  const cancelEdit = () => setEditingKey(null);
  const saveEdit = async (allocation: AssignedItemAllocation) => {
    if (!editing) return;
    if (draft === allocation.count) {
      setEditingKey(null);
      return;
    }
    const ok = await editing.onSetAllocationQuantity(group, allocation, draft);
    if (ok) setEditingKey(null);
  };

  return (
    <div className={ROW_CLASS}>
      <AssignedItemGlyph
        icon={group.icon}
        color={group.color}
        size={30}
        className="max-lg:[grid-area:ic]"
      />
      <div className="min-w-0 max-lg:[grid-area:main]">
        <div className="font-medium text-foreground">{group.name}</div>
        {group.category ? (
          <div className="mt-0.5 truncate text-text-3 text-xxs">
            {group.category}
          </div>
        ) : null}
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {visible.map((allocation) =>
            editing && editingKey === allocation.allocationKey ? (
              <AssignedItemQuantityEditor
                key={allocation.allocationKey}
                label={allocation.eventDateLabel}
                value={draft}
                busy={busy}
                onChange={setDraft}
                onSave={() => {
                  void saveEdit(allocation);
                }}
                onCancel={cancelEdit}
              />
            ) : (
              <AssignedItemAllocationChip
                key={allocation.allocationKey}
                allocation={allocation}
                onEdit={
                  canManage && !busy ? () => startEdit(allocation) : undefined
                }
              />
            ),
          )}
          {moreCount > 0 ? (
            <span className="px-0.5 text-[11px] text-text-3">
              +{moreCount} more
            </span>
          ) : null}
        </div>
      </div>
      <div className="flex items-center max-lg:[grid-area:end] max-lg:pt-1.5">
        <ItemStatusBadge tone={group.status} />
      </div>
      {editing ? (
        availability?.hasAny ? (
          <RowMenu
            group={group}
            editing={editing}
            availability={availability}
            busy={busy}
          />
        ) : (
          <span aria-hidden="true" className="max-lg:[grid-area:more]" />
        )
      ) : (
        <RowMoreRest />
      )}
    </div>
  );
};
