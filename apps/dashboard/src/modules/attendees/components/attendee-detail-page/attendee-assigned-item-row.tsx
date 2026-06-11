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
import { CheckIcon, MoreHorizontalIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import {
  type GroupActionAvailability,
  getGroupActionAvailability,
} from "@/modules/attendees/lib/attendee-detail-item-edit";
import { DotMeta } from "./attendee-detail-page-blocks";
import type {
  AssignedItem,
  AttendeeDetailItemEditing,
  LifecycleTone,
} from "./attendee-detail-view-model";

/**
 * One grouped assigned-item row. Read-only by default (Storybook fixtures and
 * any surface without an `editing` context render the exact rest-state design);
 * when an `editing` context is supplied it gains a permission-/eligibility-gated
 * More menu and an inline quantity editor. The row holds no API knowledge — it
 * calls the injected handlers and reflects `editing.busyGroupKey` for pending
 * state.
 */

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
  "grid grid-cols-[30px_1fr_auto_28px] items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-gray-50 focus-within:bg-gray-50 dark:hover:bg-hover dark:focus-within:bg-hover [&+&]:border-border-1 [&+&]:border-t max-lg:grid-cols-[30px_1fr_28px] max-lg:items-start max-lg:[grid-template-areas:'ic_main_more'_'ic_end_end']";

const RowGlyph = ({ item }: { item: AssignedItem }) => (
  <AssignedItemGlyph
    icon={item.icon}
    color={item.color}
    size={30}
    className="max-lg:[grid-area:ic]"
  />
);

const RowMain = ({ item }: { item: AssignedItem }) => (
  <div className="min-w-0 max-lg:[grid-area:main]">
    <div className="font-medium text-foreground">
      {item.quantity ? (
        <span className="text-text-2 tabular-nums">{item.quantity} </span>
      ) : null}
      {item.name}
    </div>
    <div className="mt-0.5 truncate text-text-3 text-xxs">
      <DotMeta segments={item.meta} />
    </div>
  </div>
);

const RowEnd = ({ item }: { item: AssignedItem }) => (
  <div className="flex items-center gap-2.5 max-lg:[grid-area:end] max-lg:pt-1.5">
    {item.detail ? (
      <span className="text-or text-text-3 tabular-nums">{item.detail}</span>
    ) : null}
    <ItemStatusBadge tone={item.status} />
  </div>
);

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
  item,
  editing,
  availability,
  busy,
  onEditQuantity,
}: {
  item: AssignedItem;
  editing: AttendeeDetailItemEditing;
  availability: GroupActionAvailability;
  busy: boolean;
  onEditQuantity: () => void;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={`More actions for ${item.name}`}
          disabled={busy}
          className="text-text-2 max-lg:[grid-area:more]"
        />
      }
    >
      <MoreHorizontalIcon className="size-4" aria-hidden="true" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {availability.canEditQuantity ? (
        <DropdownMenuItem onClick={onEditQuantity}>
          Edit quantity
        </DropdownMenuItem>
      ) : null}
      {availability.canApprove ? (
        <DropdownMenuItem
          onClick={() => {
            void editing.onApprove(item);
          }}
        >
          Approve
        </DropdownMenuItem>
      ) : null}
      {availability.canDecline ? (
        <DropdownMenuItem
          onClick={() => {
            void editing.onDecline(item);
          }}
        >
          Decline
        </DropdownMenuItem>
      ) : null}
      {availability.canRevoke ? (
        <DropdownMenuItem
          onClick={() => {
            void editing.onRevoke(item);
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
              void editing.onRemoveGroup(item);
            }}
          >
            Remove
          </DropdownMenuItem>
        </>
      ) : null}
    </DropdownMenuContent>
  </DropdownMenu>
);

const RowQuantityEditor = ({
  value,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  value: number;
  busy: boolean;
  onChange: (next: number) => void;
  onSave: () => void;
  onCancel: () => void;
}) => (
  <div
    role="group"
    aria-label="Edit assigned item quantity"
    className="flex items-center gap-1.5 max-lg:[grid-area:end] max-lg:pt-1.5"
    onKeyDown={(event) => {
      if (event.key === "Escape") onCancel();
    }}
  >
    <QuantityStepper
      value={value}
      onChange={onChange}
      min={1}
      disabled={busy}
      size="sm"
    />
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label="Save quantity"
      disabled={busy}
      onClick={onSave}
      className="text-status-green-fg"
    >
      <CheckIcon className="size-4" aria-hidden="true" />
    </Button>
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label="Cancel quantity edit"
      disabled={busy}
      onClick={onCancel}
      className="text-text-3"
    >
      <XIcon className="size-4" aria-hidden="true" />
    </Button>
  </div>
);

export const AssignedItemRow = ({
  item,
  editing,
}: {
  item: AssignedItem;
  editing?: AttendeeDetailItemEditing | undefined;
}) => {
  const [editingQuantity, setEditingQuantity] = useState(false);
  const [draft, setDraft] = useState(item.count);

  if (!editing) {
    return (
      <div className={ROW_CLASS}>
        <RowGlyph item={item} />
        <RowMain item={item} />
        <RowEnd item={item} />
        <RowMoreRest />
      </div>
    );
  }

  const busy = editing.busyGroupKey === item.id;
  const availability = getGroupActionAvailability(item, {
    canManage: editing.canManage,
    canApprove: editing.canApprove,
  });

  const startEdit = () => {
    setDraft(item.count);
    setEditingQuantity(true);
  };
  const cancelEdit = () => {
    setEditingQuantity(false);
    setDraft(item.count);
  };
  const saveEdit = async () => {
    if (draft === item.count) {
      setEditingQuantity(false);
      return;
    }
    const ok = await editing.onSetQuantity(item, draft);
    if (ok) setEditingQuantity(false);
  };

  return (
    <div className={ROW_CLASS}>
      <RowGlyph item={item} />
      <RowMain item={item} />
      {editingQuantity ? (
        <RowQuantityEditor
          value={draft}
          busy={busy}
          onChange={setDraft}
          onSave={() => {
            void saveEdit();
          }}
          onCancel={cancelEdit}
        />
      ) : (
        <RowEnd item={item} />
      )}
      {editingQuantity || !availability.hasAny ? (
        <span aria-hidden="true" className="max-lg:[grid-area:more]" />
      ) : (
        <RowMenu
          item={item}
          editing={editing}
          availability={availability}
          busy={busy}
          onEditQuantity={startEdit}
        />
      )}
    </div>
  );
};
