import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import type { AttendeeRelationType } from "@runsheet/validation";
import { useCallback, useMemo } from "react";
import { useGuardedAction } from "@/lib/use-guarded-action";
import { useAttendeesList } from "@/modules/attendees/api/use-attendees-list";
import {
  type AddRelatedAttendeeInput,
  useRelatedAttendeeMutations,
} from "@/modules/attendees/api/use-related-attendee-mutations";
import type { RelatedCandidate } from "@/modules/attendees/components/attendee-related-section/types";
import { useActiveEvent } from "@/modules/events/context/event-context";

/**
 * Related-attendee actions for the detail page. Loads same-event candidates for
 * the Add dialog and exposes row-level remove/edit handlers. There is no update
 * mutation, so editing a relationship is a remove + re-add (non-atomic — a
 * `updateRelatedAttendee` mutation would be the proper follow-up). `addRelated`
 * is the bound mutation the (self-toasting) `AddRelatedDialog` calls directly.
 */
export const useAttendeeRelatedActions = ({
  attendeeId,
  canManage,
  refetch,
}: {
  attendeeId: string;
  canManage: boolean;
  refetch: () => void;
}) => {
  const t = useTranslation();
  const { event } = useActiveEvent();
  const mutations = useRelatedAttendeeMutations();
  const { busyKey: busyId, run: runGuarded } = useGuardedAction({ refetch });

  const listQuery = useAttendeesList({
    eventId: event.id,
    includeAssignedItems: false,
    pause: !canManage,
  });
  const candidates = useMemo<RelatedCandidate[]>(
    () =>
      listQuery.rows.map((row) => ({
        id: row.id,
        name: row.name,
        displayId: row.displayId,
      })),
    [listQuery.rows],
  );

  const run = useCallback(
    (
      busyKey: string,
      operation: () => Promise<void>,
      successKey: TranslationKey,
      errorKey: TranslationKey,
    ): Promise<boolean> =>
      runGuarded(busyKey, operation, t(successKey), () => t(errorKey)),
    [runGuarded, t],
  );

  /** Bound add mutation for the self-toasting `AddRelatedDialog`. */
  const addRelated = useCallback(
    (input: AddRelatedAttendeeInput) =>
      mutations.addRelatedAttendee(attendeeId, input),
    [attendeeId, mutations],
  );

  const removeRelated = useCallback(
    (linkId: string, relatedAttendeeId: string): Promise<boolean> =>
      run(
        linkId,
        async () => {
          await mutations.removeRelatedAttendee(attendeeId, relatedAttendeeId);
        },
        "attendees.related.removeSuccess",
        "attendees.related.removeError",
      ),
    [attendeeId, mutations, run],
  );

  const editRelation = useCallback(
    (
      linkId: string,
      relatedAttendeeId: string,
      relationType: AttendeeRelationType | null,
    ): Promise<boolean> =>
      run(
        linkId,
        async () => {
          // No update mutation — re-create the link with the new relation type.
          await mutations.removeRelatedAttendee(attendeeId, relatedAttendeeId);
          await mutations.addRelatedAttendee(attendeeId, {
            relatedAttendeeId,
            ...(relationType ? { relationType } : {}),
          });
        },
        "attendees.related.editSuccess",
        "attendees.related.editError",
      ),
    [attendeeId, mutations, run],
  );

  return { candidates, busyId, addRelated, removeRelated, editRelation };
};
