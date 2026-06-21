import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useMutation } from "urql";
import {
  CheckInAttendeeMutation,
  UndoAttendeeCheckInMutation,
} from "@/graphql/mutations/check-in";
import { coerceAppError, getSafeAppErrorMessageKey } from "@/lib/app-error";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";

/**
 * Check-in actions: check in / undo / and the permission-gated "Approve & check
 * in" combo. Approve-and-check-in is two operations, not one transaction — if
 * approval succeeds but the check-in fails, the attendee stays approved and we
 * surface that explicitly (the user can retry the check-in). Every action runs
 * a single toast and refetch; a ref guard blocks concurrent submits.
 */
export const useCheckInActions = ({
  eventId,
  refetch,
}: {
  eventId: string;
  refetch: () => void;
}) => {
  const t = useTranslation();
  const { approveAttendee } = useAttendeeMutations(eventId);
  const [, checkInExec] = useMutation(CheckInAttendeeMutation);
  const [, undoExec] = useMutation(UndoAttendeeCheckInMutation);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  const checkInRequest = useCallback(
    (attendeeId: string, eventDateId: string | null) =>
      checkInExec({ attendeeId, input: { eventDateId } }).then(
        unwrapMutationPayload((data) => data?.checkInAttendee),
      ),
    [checkInExec],
  );

  const run = useCallback(
    async (action: () => Promise<unknown>, successKey: TranslationKey) => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      try {
        await action();
        toast.success(t(successKey));
        return true;
      } catch (caught) {
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(caught))));
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        refetch();
      }
    },
    [refetch, t],
  );

  const checkIn = useCallback(
    (attendeeId: string, eventDateId: string | null) =>
      run(
        () => checkInRequest(attendeeId, eventDateId),
        "events.checkIn.toast.checkedIn",
      ),
    [checkInRequest, run],
  );

  const undoCheckIn = useCallback(
    (attendeeId: string, eventDateId: string | null) =>
      run(
        () =>
          undoExec({ attendeeId, eventDateId }).then(
            unwrapMutationPayload((data) => data?.undoAttendeeCheckIn),
          ),
        "events.checkIn.toast.undone",
      ),
    [run, undoExec],
  );

  const approveAndCheckIn = useCallback(
    async (
      attendeeId: string,
      eventDateId: string | null,
    ): Promise<boolean> => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      try {
        await approveAttendee(attendeeId);
      } catch (caught) {
        toast.error(t(getSafeAppErrorMessageKey(coerceAppError(caught))));
        busyRef.current = false;
        setBusy(false);
        refetch();
        return false;
      }
      refetch(); // reflect the approval before the check-in resolves
      try {
        await checkInRequest(attendeeId, eventDateId);
        toast.success(t("events.checkIn.toast.checkedIn"));
        return true;
      } catch {
        // Approval persisted; only the check-in failed. Leave the attendee
        // approved and let the operator retry the check-in.
        toast.error(t("events.checkIn.toast.approvedCheckInFailed"));
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        refetch();
      }
    },
    [approveAttendee, checkInRequest, refetch, t],
  );

  return { busy, checkIn, undoCheckIn, approveAndCheckIn };
};
