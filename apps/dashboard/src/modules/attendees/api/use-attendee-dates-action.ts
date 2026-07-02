import { useTranslation } from "@runsheet/i18n";
import { useCallback } from "react";
import { useGuardedAction } from "@/lib/use-guarded-action";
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
  const { busyKey, run } = useGuardedAction({ refetch });

  const save = useCallback(
    (eventDateIds: string[]): Promise<boolean> => {
      if (!attendeeId) return Promise.resolve(false);
      return run(
        "dates",
        () => mutations.updateAttendee(attendeeId, { eventDateIds }),
        t("attendees.detail.dates.updated"),
        (error) => buildAttendeeDatesErrorMessage(error, t),
      );
    },
    [attendeeId, mutations, run, t],
  );

  return { saving: busyKey !== null, save };
};
