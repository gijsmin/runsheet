import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import {
  StatusBadge,
  type StatusBadgeTone,
} from "@runsheet/ui/components/data-display/status-badge";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import { cn } from "@runsheet/ui/lib/utils";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "@runsheet/ui/motion/react";
import {
  BanIcon,
  CheckIcon,
  ChevronRightIcon,
  MoreHorizontalIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import { AssignedItemGlyph } from "@/modules/attendees/components/assigned-items/assigned-item-glyph";
import {
  type GroupActionAvailability,
  getGroupActionAvailability,
} from "@/modules/attendees/lib/attendee-detail-item-edit";
import { AssignedItemAllocationChips } from "./attendee-assigned-item-allocation-chips";
import { AssignedItemExpandedEditor } from "./attendee-assigned-item-expanded-editor";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
  LifecycleTone,
} from "./attendee-detail-view-model";

/**
 * One parent item row. Collapsed: glyph · name · category · read-only date chips
 * · status · More menu. When an `editing` context is supplied the row's left
 * content becomes a toggle that expands an animated in-row editor (one stepper
 * line per date); the More menu carries only secondary/destructive actions.
 * Expansion is owned by the section (one row open at a time) and passed in via
 * `expanded`/`onToggleExpand`. Without `editing` (Storybook reference fixtures)
 * the row is the static collapsed design. No API knowledge — calls injected
 * handlers, reflects `editing.busyGroupKey` for pending state.
 */

const STATUS_BADGE_TONE: Record<LifecycleTone, StatusBadgeTone> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
  issued: "neutral",
};

const STATUS_LABEL_KEY: Record<"pending" | "approved", TranslationKey> = {
  pending: "attendees.detail.page.itemStatusPending",
  approved: "attendees.detail.page.itemStatusApproved",
};

export const ItemStatusBadge = ({ tone }: { tone: "pending" | "approved" }) => {
  const t = useTranslation();
  return (
    <StatusBadge
      label={t(STATUS_LABEL_KEY[tone])}
      tone={STATUS_BADGE_TONE[tone]}
      dot
      className="px-2 py-0.5 text-or"
    />
  );
};

const RowBody = ({
  group,
  showAllAllocations,
  dateScoped = false,
}: {
  group: AssignedItemGroup;
  showAllAllocations: boolean;
  /** Items tab grouped by date: the date is the group header, so prefix the
      quantity onto the name and drop the redundant single date chip. */
  dateScoped?: boolean;
}) => {
  const name =
    dateScoped && group.totalCount > 1
      ? `${group.totalCount}× ${group.name}`
      : group.name;
  return (
    <>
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
        {dateScoped ? null : (
          <AssignedItemAllocationChips
            allocations={group.allocations}
            showAll={showAllAllocations}
            className="mt-1.5"
          />
        )}
      </span>
    </>
  );
};

/** The inert rest-state "⋯" affordance shown when the row is read-only. */
export const RowMoreRest = () => {
  const t = useTranslation();
  return (
    <Button
      type="button"
      aria-label={t("attendees.items.more")}
      variant="ghost"
      size="icon-xs"
      className="text-text-2"
    >
      <MoreHorizontalIcon className="size-4" aria-hidden="true" />
    </Button>
  );
};

const RowMenu = ({
  group,
  editing,
  availability,
  busy,
  dateLabel,
  spansMultipleDates,
  onRequestRemove,
  onRequestRemoveAll,
}: {
  group: AssignedItemGroup;
  editing: AttendeeDetailItemEditing;
  availability: GroupActionAvailability;
  busy: boolean;
  /** Date label of this row when grouped by date (null = General); drives the remove wording. */
  dateLabel?: string | null | undefined;
  /** True when the item spans more than one allocation → offer "Remove from all dates". */
  spansMultipleDates: boolean;
  /** Remove this row's allocation (the date, or the item when single-allocation). */
  onRequestRemove: () => void;
  /** Remove the item from every date (only used when `spansMultipleDates`). */
  onRequestRemoveAll: () => void;
}) => {
  const t = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={
              dateLabel
                ? t("attendees.items.moreAriaOnDate", {
                    name: group.name,
                    date: dateLabel,
                  })
                : t("attendees.items.moreAria", { name: group.name })
            }
            disabled={busy}
            className="text-text-2"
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
            <CheckIcon aria-hidden="true" />
            {t("attendees.items.approve")}
          </DropdownMenuItem>
        ) : null}
        {availability.canDecline ? (
          <DropdownMenuItem
            onClick={() => {
              void editing.onDecline(group);
            }}
          >
            <XIcon aria-hidden="true" />
            {t("attendees.items.decline")}
          </DropdownMenuItem>
        ) : null}
        {availability.canRevoke ? (
          <DropdownMenuItem
            onClick={() => {
              void editing.onRevoke(group);
            }}
          >
            <BanIcon aria-hidden="true" />
            {t("attendees.items.revoke")}
          </DropdownMenuItem>
        ) : null}
        {availability.canRemove ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onRequestRemove}>
              <Trash2Icon aria-hidden="true" />
              {spansMultipleDates && dateLabel
                ? t("attendees.items.removeFromDate")
                : t("attendees.items.remove")}
            </DropdownMenuItem>
            {spansMultipleDates ? (
              <DropdownMenuItem
                variant="destructive"
                onClick={onRequestRemoveAll}
              >
                <Trash2Icon aria-hidden="true" />
                {t("attendees.items.removeFromAllDates")}
              </DropdownMenuItem>
            ) : null}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export const AssignedItemRow = ({
  group,
  editing,
  showAllAllocations = false,
  expanded = false,
  onToggleExpand,
  fullGroup,
  dateLabel,
}: {
  group: AssignedItemGroup;
  editing?: AttendeeDetailItemEditing | undefined;
  /** Items tab shows every allocation chip; overview caps them. */
  showAllAllocations?: boolean;
  expanded?: boolean;
  onToggleExpand?: (() => void) | undefined;
  /** When set, the row is date-scoped (Items tab grouped by date): `group` is a
      single-allocation projection and `fullGroup` is the all-dates remove target. */
  fullGroup?: AssignedItemGroup | undefined;
  /** This row's date label (null = General), for the per-date remove confirm. */
  dateLabel?: string | null | undefined;
}) => {
  const t = useTranslation();
  const reduceMotion = useReducedMotion();
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeAllOpen, setRemoveAllOpen] = useState(false);

  const dateScoped = Boolean(fullGroup);
  const spansMultipleDates = fullGroup
    ? fullGroup.allocations.length > 1
    : false;
  const busy = editing?.busyGroupKey === group.groupKey;
  const busyAll = Boolean(
    editing && fullGroup && editing.busyGroupKey === fullGroup.groupKey,
  );
  const availability = editing
    ? getGroupActionAvailability(group, {
        canManage: editing.canManage,
        canApprove: editing.canApprove,
      })
    : null;
  const expandable = Boolean(editing && onToggleExpand);
  // Per-date primary remove copy applies only when the item actually spans dates.
  const perDateRemove = dateScoped && spansMultipleDates && Boolean(dateLabel);

  return (
    <div className="[&+&]:border-border-1 [&+&]:border-t">
      <div className="flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-gray-50 dark:hover:bg-hover">
        {expandable ? (
          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={expanded}
            aria-label={
              dateScoped && dateLabel
                ? t(
                    expanded
                      ? "attendees.detail.page.collapseItemOnDate"
                      : "attendees.detail.page.expandItemOnDate",
                    { name: group.name, date: dateLabel },
                  )
                : t(
                    expanded
                      ? "attendees.detail.page.collapseItem"
                      : "attendees.detail.page.expandItem",
                    { name: group.name },
                  )
            }
            className="flex min-w-0 flex-1 items-start gap-2.5 rounded text-left"
          >
            <ChevronRightIcon
              className={cn(
                "mt-1 size-4 shrink-0 text-text-3 transition-transform motion-reduce:transition-none",
                expanded && "rotate-90",
              )}
              aria-hidden="true"
            />
            <RowBody
              group={group}
              showAllAllocations={showAllAllocations}
              dateScoped={dateScoped}
            />
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <RowBody
              group={group}
              showAllAllocations={showAllAllocations}
              dateScoped={dateScoped}
            />
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1 pt-0.5">
          <ItemStatusBadge tone={group.status} />
          {editing ? (
            availability?.hasAny ? (
              <RowMenu
                group={group}
                editing={editing}
                availability={availability}
                busy={busy}
                dateLabel={dateLabel}
                spansMultipleDates={spansMultipleDates}
                onRequestRemove={() => setRemoveOpen(true)}
                onRequestRemoveAll={() => setRemoveAllOpen(true)}
              />
            ) : null
          ) : (
            <RowMoreRest />
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expandable && expanded && editing && onToggleExpand ? (
          <motion.div
            key="editor"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.16, ease: [0.4, 0, 0.2, 1] }
            }
            className="overflow-hidden"
          >
            <AssignedItemExpandedEditor
              group={group}
              editing={editing}
              onClose={onToggleExpand}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {editing ? (
        <ConfirmDialog
          open={removeOpen}
          onOpenChange={setRemoveOpen}
          tone="destructive"
          title={t(
            perDateRemove
              ? "attendees.detail.page.removeDateTitle"
              : "attendees.detail.page.removeItemTitle",
            { name: group.name, date: dateLabel ?? "" },
          )}
          description={
            perDateRemove
              ? t(
                  group.totalCount === 1
                    ? "attendees.detail.page.removeDateDescriptionOne"
                    : "attendees.detail.page.removeDateDescriptionOther",
                  {
                    count: group.totalCount,
                    name: group.name,
                    date: dateLabel ?? "",
                  },
                )
              : t(
                  group.totalCount === 1
                    ? "attendees.detail.page.removeItemDescriptionOne"
                    : "attendees.detail.page.removeItemDescriptionOther",
                  { count: group.totalCount, name: group.name },
                )
          }
          confirmLabel={t(
            perDateRemove
              ? "attendees.items.removeFromDate"
              : "attendees.items.remove",
          )}
          confirming={busy}
          onConfirm={() => {
            void editing.onRemoveGroup(group);
            setRemoveOpen(false);
          }}
        />
      ) : null}

      {editing && fullGroup && spansMultipleDates ? (
        <ConfirmDialog
          open={removeAllOpen}
          onOpenChange={setRemoveAllOpen}
          tone="destructive"
          title={t("attendees.detail.page.removeItemTitle", {
            name: fullGroup.name,
          })}
          description={t(
            fullGroup.totalCount === 1
              ? "attendees.detail.page.removeItemDescriptionOne"
              : "attendees.detail.page.removeItemDescriptionOther",
            { count: fullGroup.totalCount, name: fullGroup.name },
          )}
          confirmLabel={t("attendees.items.removeFromAllDates")}
          confirming={busyAll}
          onConfirm={() => {
            void editing.onRemoveGroup(fullGroup);
            setRemoveAllOpen(false);
          }}
        />
      ) : null}
    </div>
  );
};
