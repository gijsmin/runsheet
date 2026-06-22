import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@runsheet/ui/components/ui/dropdown-menu";
import {
  BadgeCheckIcon,
  BanIcon,
  CheckIcon,
  MoreHorizontalIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { useState } from "react";
import {
  getGroupActionAvailability,
  issuableIdsForGroup,
  pendingIdsForGroup,
} from "@/modules/attendees/lib/attendee-detail-item-edit";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";

/**
 * The per-row More menu inside the matrix's sticky item cell. Acts on the WHOLE
 * item group via the existing live handlers: approve / decline / revoke the
 * group's eligible copies, and remove the item entirely (per-date removal is
 * "type 0 into that date's cell"). Gated by the existing permission/eligibility
 * helper — the menu renders nothing when no action applies (e.g. a zero-allocation
 * row, or a read-only viewer). The dropdown + confirm portal out of the
 * horizontally-scrolling table.
 */
export const AttendeeItemsMatrixRowMenu = ({
  group,
  editing,
}: {
  group: AssignedItemGroup;
  editing: AttendeeDetailItemEditing;
}) => {
  const t = useTranslation();
  const [removeOpen, setRemoveOpen] = useState(false);
  const availability = getGroupActionAvailability(group, {
    canManage: editing.canManage,
    canApprove: editing.canApprove,
    canIssue: editing.canIssue,
  });
  if (!availability.hasAny) return null;
  const busy = editing.busyGroupKey === group.groupKey;
  // Compute the id arrays once (each is a flatMap+filter over allocations).
  const issuableIds = issuableIdsForGroup(group);
  const pendingIds = pendingIdsForGroup(group);
  // When Approve & issue is offered it already issues these approved copies, so
  // hide the standalone Issue remaining — matching the cell popover.
  const showIssueRemaining =
    availability.canIssueRemaining && !availability.canApproveAndIssue;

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
          {showIssueRemaining ? (
            <DropdownMenuItem
              onClick={() => {
                void editing.onIssueRecords(group.groupKey, issuableIds);
              }}
            >
              <BadgeCheckIcon aria-hidden="true" />
              {t("attendees.items.issueRemaining", {
                count: issuableIds.length,
              })}
            </DropdownMenuItem>
          ) : null}
          {availability.canApproveAndIssue ? (
            <DropdownMenuItem
              onClick={() => {
                void editing.onApproveAndIssueRecords(group.groupKey, {
                  approveIds: pendingIds,
                  issueIds: [...pendingIds, ...issuableIds],
                });
              }}
            >
              <BadgeCheckIcon aria-hidden="true" />
              {t("attendees.items.approveAndIssueRemaining", {
                count: pendingIds.length + issuableIds.length,
              })}
            </DropdownMenuItem>
          ) : null}
          {availability.canRemove ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setRemoveOpen(true)}
              >
                <Trash2Icon aria-hidden="true" />
                {t("attendees.items.remove")}
              </DropdownMenuItem>
            </>
          ) : null}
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
          void editing.onRemoveGroup(group);
          setRemoveOpen(false);
        }}
      />
    </>
  );
};
