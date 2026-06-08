import { useTranslation } from "@runsheet/i18n";
import { WorkspacePaneFooter } from "@runsheet/ui/components/layout/workspace";
import { Button } from "@runsheet/ui/components/ui/button";
import { ArrowRightIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { AttendeePermissions } from "@/modules/attendees/lib/permissions";
import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";

type AttendeeDecisionBarProps = {
  status: AttendeeStatusGroup;
  permissions: AttendeePermissions;
  isArchived: boolean;
  /** Left-aligned lifecycle summary (e.g. "3 items pending review · Submitted Jun 14"). */
  summary: string;
  /**
   * Whether there are still pending items the viewer can approve. Keeps the
   * Approve action live (to approve those items) even after the attendee itself
   * is approved; the button only goes disabled once nothing is left to approve.
   */
  hasPendingItems: boolean;
  approve: () => Promise<unknown>;
  decline: () => Promise<unknown>;
  onChanged: () => void;
};

/**
 * Footer decision belt: lifecycle summary plus approve/decline actions gated by
 * attendee permissions. Read-only on an archived event.
 */
export const AttendeeDecisionBar = ({
  status,
  permissions,
  isArchived,
  summary,
  hasPendingItems,
  approve,
  decline,
  onChanged,
}: AttendeeDecisionBarProps) => {
  const t = useTranslation();
  const [busy, setBusy] = useState(false);

  const canApprove = permissions.canApprove && !isArchived;
  const canDecline = permissions.canDecline && !isArchived;
  const canDecide = canApprove || canDecline;
  const archivedReadOnly =
    isArchived && (permissions.canApprove || permissions.canDecline);

  if (!canDecide && !archivedReadOnly) {
    return null;
  }

  const run = (action: () => Promise<unknown>, successMessage: string) => {
    setBusy(true);
    void action()
      .then(() => {
        toast.success(successMessage);
        onChanged();
      })
      .catch(() => {
        toast.error(t("attendees.actionBar.actionError"));
      })
      .finally(() => setBusy(false));
  };

  return (
    <WorkspacePaneFooter className="justify-between gap-2 px-4 py-2.5">
      <span className="hidden min-w-0 flex-1 truncate text-[11.5px] text-text-3 sm:block">
        {archivedReadOnly && !canDecide
          ? t("attendees.actionBar.readOnly")
          : summary}
      </span>
      <div className="flex w-full items-center gap-2 sm:w-auto sm:justify-end">
        {canDecide ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled
            className="h-8 px-3 text-text-2"
          >
            {t("attendees.actionBar.requestChanges")}
          </Button>
        ) : null}
        {canDecline ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || status === "DECLINED"}
            className="h-8 flex-1 border-destructive/25 bg-destructive/5 px-4 text-destructive hover:bg-destructive/10 sm:flex-none"
            onClick={() =>
              run(decline, t("attendees.actionBar.declineSuccess"))
            }
          >
            <XIcon data-icon="inline-start" aria-hidden="true" />
            {t("attendees.actionBar.decline")}
          </Button>
        ) : null}
        {canApprove ? (
          <Button
            type="button"
            size="sm"
            aria-label={t("attendees.actionBar.approveAttendee")}
            disabled={busy || (status === "APPROVED" && !hasPendingItems)}
            className="h-8 flex-1 px-4 sm:flex-none"
            onClick={() =>
              run(approve, t("attendees.actionBar.approveSuccess"))
            }
          >
            {t("attendees.actionBar.approve")}
            <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </WorkspacePaneFooter>
  );
};
