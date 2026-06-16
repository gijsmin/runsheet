import { useTranslation } from "@runsheet/i18n";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { useAttendeeMutations } from "@/modules/attendees/api/use-attendee-mutations";
import { buildAttendeeDatesErrorMessage } from "@/modules/attendees/lib/attendee-dates-errors";
import { useActiveEvent } from "@/modules/events/context/event-context";

/**
 * Inline attending-dates editor for the detail page. Replaces the attendee's
 * selected event dates via `updateAttendee({ eventDateIds })`, guards concurrent
 * submits, toasts success/failure (naming the blocking items on a date conflict),
 * and refetches so the controlled date selector reflects server truth — a
 * rejected change reverts because the server value never moved. Mirrors the
 * mutation/error/refetch pattern of the other detail action hooks.
 */
export const useAttendeeDatesAction = ({
  attendeeId,
  refetch,
}: {
  /** Canonical attendee UUID. */
  attendeeId: string;
  /** Refetch the detail (+ activity) queries after a change settles. */
  refetch: () => void;
}) => {
  const t = useTranslation();
  const { event } = useActiveEvent();
  const mutations = useAttendeeMutations(event.id);
  const busyRef = useRef(false);
  const [saving, setSaving] = useState(false);

  const save = useCallback(
    async (eventDateIds: string[]): Promise<boolean> => {
      if (busyRef.current || !attendeeId) return false;
      busyRef.current = true;
      setSaving(true);
      try {
        await mutations.updateAttendee(attendeeId, { eventDateIds });
        toast.success(t("attendees.detail.dates.updated"));
        return true;
      } catch (error) {
        toast.error(buildAttendeeDatesErrorMessage(error, t));
        return false;
      } finally {
        busyRef.current = false;
        setSaving(false);
        refetch();
      }
    },
    [attendeeId, mutations, refetch, t],
  );

  return { saving, save };
};
