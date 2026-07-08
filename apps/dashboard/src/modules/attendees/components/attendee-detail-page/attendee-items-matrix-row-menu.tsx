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
import { BanIcon, CheckIcon, MoreHorizontalIcon, XIcon } from "lucide-react";
import { useState } from "react";
import type { AssignedItemAllocation } from "@/modules/attendees/lib/attendee-detail-items";
import type {
  AssignedItemGroup,
  AttendeeDetailItemEditing,
} from "./attendee-detail-view-model";

/** "Show 1", "Show 1 and Show 2", "Show 1, Show 2 and Show 3". */
const formatDateList = (labels: readonly string[]): string =>
  labels.length <= 1
    ? (labels[0] ?? "")
    : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;

/**
 * The per-row More menu inside the matrix's sticky item cell. It holds only
 * true row-level BATCH status actions with short labels — approve/decline the
 * row's pending allocations, revoke its unissued approved allocations — never
 * cell-scoped editing. Editing an approved quantity is per-cell (each date has
 * its own count), so that happens by clicking the specific date cell, not from
 * here. Destructive/negative batch actions confirm (`…`), and their dialogs
 * carry the full scope: item name, affected count, dates, and the issued
 * caveat. Issued copies are locked (0035) and are never revoked. The menu hides
 * an action that does not apply and renders nothing when none does.
 */
export const AttendeeItemsMatrixRowMenu = ({
  group,
  editing,
}: {
  group: AssignedItemGroup;
  editing: AttendeeDetailItemEditing;
}) => {
  const t = useTranslation();
  const [declineOpen, setDeclineOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);

  const pending = group.pendingCount;
  const issued = group.issuedCount ?? 0;
  // Unissued approved copies — the only approved copies revoke may touch.
  const revokable =
    group.issuableCount ?? Math.max(0, group.approvedCount - issued);

  const showPending = editing.canApprove && pending > 0;
  const showRevoke = editing.canApprove && revokable > 0;
  if (!showPending && !showRevoke) return null;

  const busy = editing.busyGroupKey === group.groupKey;

  // Labelled dates an action spans, for the confirmation scope clause.
  const datesFor = (
    predicate: (allocation: AssignedItemAllocation) => boolean,
  ): string[] =>
    group.allocations
      .filter(predicate)
      .map((allocation) => allocation.eventDateLabel)
      .filter((label): label is string => Boolean(label));
  const scopeClause = (dates: string[]): string =>
    dates.length > 0
      ? ` ${t("attendees.items.menu.acrossDates", { dates: formatDateList(dates) })}`
      : "";

  const declineScope = scopeClause(datesFor((a) => a.pendingCount > 0));
  const revokeScope = scopeClause(
    datesFor(
      (a) => (a.issuableCount ?? a.approvedCount - (a.issuedCount ?? 0)) > 0,
    ),
  );
  const issuedNote =
    issued > 0 ? ` ${t("attendees.items.menu.issuedUnchanged")}` : "";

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
        <DropdownMenuContent align="end" className="max-w-[18rem] w-full">
          {showPending ? (
            <>
              <DropdownMenuItem onClick={() => void editing.onApprove(group)}>
                <CheckIcon aria-hidden="true" />
                {t("attendees.items.menu.approvePending")}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDeclineOpen(true)}>
                <XIcon aria-hidden="true" />
                {t("attendees.items.menu.declinePending")}
              </DropdownMenuItem>
            </>
          ) : null}

          {showPending && showRevoke ? <DropdownMenuSeparator /> : null}

          {showRevoke ? (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setRevokeOpen(true)}
            >
              <BanIcon aria-hidden="true" />
              {t("attendees.items.menu.revokeApproved")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={declineOpen}
        onOpenChange={setDeclineOpen}
        title={t("attendees.items.menu.declineConfirmTitle")}
        description={t(
          pending === 1
            ? "attendees.items.menu.declineConfirmBody"
            : "attendees.items.menu.declineConfirmBodyPlural",
          { count: pending, name: group.name, scope: declineScope },
        )}
        confirmLabel={t("attendees.items.menu.declineConfirmAction")}
        confirming={busy}
        onConfirm={() => {
          void editing.onDecline(group);
          setDeclineOpen(false);
        }}
      />

      <ConfirmDialog
        open={revokeOpen}
        onOpenChange={setRevokeOpen}
        tone="destructive"
        title={t("attendees.items.menu.revokeConfirmTitle")}
        description={`${t(
          revokable === 1
            ? "attendees.items.menu.revokeConfirmBody"
            : "attendees.items.menu.revokeConfirmBodyPlural",
          { count: revokable, name: group.name, scope: revokeScope },
        )}${issuedNote}`}
        confirmLabel={t("attendees.items.menu.revokeConfirmAction")}
        confirming={busy}
        onConfirm={() => {
          void editing.onRevoke(group);
          setRevokeOpen(false);
        }}
      />
    </>
  );
};
