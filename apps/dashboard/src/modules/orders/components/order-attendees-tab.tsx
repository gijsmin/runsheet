import { useTranslation } from "@runsheet/i18n";
import { StatusBadge } from "@runsheet/ui/components/data-display/status-badge";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { Button } from "@runsheet/ui/components/ui/button";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import { useState } from "react";
import { toast } from "sonner";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { useActiveEvent } from "@/modules/events/context/event-context";
import type { OrderDetailRecord } from "@/modules/orders/api/use-order";
import {
  type OrderAttendeeRow,
  useOrderAttendees,
} from "@/modules/orders/api/use-order-review";
import { DeclineNoteDialog } from "@/modules/orders/components/decline-note-dialog";

/**
 * Order Attendees tab (spec 0032): the order's attendee rows with
 * approve/decline review actions through the existing attendee mutations.
 * Decline captures an optional reviewer note; actions a role lacks stay
 * visible but disabled with the reason.
 */
export const OrderAttendeesTab = ({
  order,
  onChanged,
}: {
  order: OrderDetailRecord;
  onChanged: () => void;
}) => {
  const t = useTranslation();
  const { event, isArchived } = useActiveEvent();
  const permissions = event.permissions;
  const canViewAttendees = permissions.includes("attendee.view");
  const canApprove = permissions.includes("attendee.approve") && !isArchived;
  const canDecline = permissions.includes("attendee.decline") && !isArchived;

  const { attendees, fetching, error, refetch } = useOrderAttendees({
    orderId: order.id,
    pause: !canViewAttendees,
  });
  const { approveAttendee, declineAttendee } = useAttendeeMutations(event.id);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [decliningRow, setDecliningRow] = useState<OrderAttendeeRow | null>(
    null,
  );

  if (!canViewAttendees) {
    return (
      <AlertMessage tone="warning" size="sm">
        {t("orders.attendeesTab.accessLimited")}
      </AlertMessage>
    );
  }
  if (fetching && attendees.length === 0) {
    return (
      <div className="grid place-items-center p-8">
        <Spinner />
      </div>
    );
  }
  if (error) {
    return (
      <AlertMessage tone="error" size="sm">
        {t("orders.attendeesTab.errorTitle")} {error.message}
      </AlertMessage>
    );
  }
  if (attendees.length === 0) {
    return (
      <p className="rounded-lg border border-border bg-surface-2 p-4 text-text-3 text-xs">
        {t("orders.attendeesTab.empty")}
      </p>
    );
  }

  const disabledReason = isArchived
    ? t("orders.review.archived")
    : t("orders.review.noPermission");

  const runReview = async (
    attendeeId: string,
    action: () => Promise<unknown>,
  ) => {
    if (busyId) return;
    setBusyId(attendeeId);
    try {
      await action();
      refetch();
      onChanged();
      setDecliningRow(null);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <ul className="divide-y divide-border-1">
        {attendees.map((attendee) => (
          <li
            key={attendee.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-xs"
          >
            <span className="w-16 shrink-0 font-mono text-text-3">
              {attendee.displayId}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-foreground">
                {attendee.name}
              </span>
              <span className="block truncate text-text-3">
                {attendee.email ?? ""}
              </span>
            </span>
            <span className="hidden text-text-3 sm:block">
              {attendee.guestlist.name}
            </span>
            <AttendeeStatusBadge status={attendee.status} />
            {attendee.reviewNote ? (
              <span className="basis-full text-text-3">
                {t("orders.attendeesTab.reviewNote", {
                  note: attendee.reviewNote,
                })}
              </span>
            ) : null}
            <span className="flex items-center gap-1.5">
              {attendee.status !== "APPROVED" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canApprove || busyId !== null}
                  title={canApprove ? undefined : disabledReason}
                  onClick={() =>
                    void runReview(attendee.id, () =>
                      approveAttendee(attendee.id),
                    )
                  }
                >
                  {t("orders.attendeesTab.approve")}
                </Button>
              ) : null}
              {attendee.status !== "DECLINED" ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canDecline || busyId !== null}
                  title={canDecline ? undefined : disabledReason}
                  onClick={() => setDecliningRow(attendee)}
                >
                  {t("orders.attendeesTab.decline")}
                </Button>
              ) : null}
            </span>
          </li>
        ))}
      </ul>

      <DeclineNoteDialog
        open={decliningRow !== null}
        onOpenChange={(open) => {
          if (!open) setDecliningRow(null);
        }}
        busy={busyId !== null}
        onConfirm={(note) => {
          if (!decliningRow) return;
          void runReview(decliningRow.id, () =>
            declineAttendee(decliningRow.id, undefined, note),
          );
        }}
      />
    </div>
  );
};

const AttendeeStatusBadge = ({
  status,
}: {
  status: OrderAttendeeRow["status"];
}) => {
  const t = useTranslation();
  return status === "APPROVED" ? (
    <StatusBadge
      label={t("orders.attendeesTab.statusApproved")}
      tone="success"
      variant="outline"
    />
  ) : status === "DECLINED" ? (
    <StatusBadge
      label={t("orders.attendeesTab.statusDeclined")}
      tone="danger"
      variant="outline"
    />
  ) : (
    <StatusBadge
      label={t("orders.attendeesTab.statusPending")}
      tone="warning"
      variant="outline"
    />
  );
};
