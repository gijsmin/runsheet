import { useCallback } from "react";
import { useMutation } from "urql";
import { ApproveAttendeeMutation } from "@/graphql/mutations/approve-attendee";
import { ChangeAttendeeGuestlistMutation } from "@/graphql/mutations/change-attendee-guestlist";
import { CreateAttendeeMutation } from "@/graphql/mutations/create-attendee";
import { DeclineAttendeeMutation } from "@/graphql/mutations/decline-attendee";
import { DeleteAttendeeMutation } from "@/graphql/mutations/delete-attendee";
import { RestoreAttendeeMutation } from "@/graphql/mutations/restore-attendee";
import { SetAttendeeCustomFieldValuesMutation } from "@/graphql/mutations/set-attendee-custom-field-values";
import { UpdateAttendeeMutation } from "@/graphql/mutations/update-attendee";
import { notifyEventNavCountsStale } from "@/lib/event-nav-counts";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type CreateAttendeeInput = VariablesOf<
  typeof CreateAttendeeMutation
>["input"];
export type UpdateAttendeeInput = VariablesOf<
  typeof UpdateAttendeeMutation
>["input"];
export type SetAttendeeCustomFieldValuesInput = VariablesOf<
  typeof SetAttendeeCustomFieldValuesMutation
>["input"];

/**
 * Broadcasts a sidebar-counts refresh after a mutation that changes how many
 * attendees a guestlist holds (create/delete/restore/move). See
 * `@/lib/event-nav-counts` for why this needs an explicit signal.
 */
const refreshNavCounts = <T>(result: T): T => {
  notifyEventNavCountsStale();
  return result;
};

/**
 * Attendee-level lifecycle/CRUD mutations. Each resolves to the updated
 * `Attendee` and throws an `AppError` on failure via `unwrapMutationPayload`;
 * the consuming surface maps it to `toast.error` and refetches. Persisted
 * operations omit `__typename`, so urql's document cache can't auto-invalidate —
 * callers refetch explicitly, and count-changing mutations broadcast via
 * `refreshNavCounts` so the event sidebar counts stay live.
 */
export const useAttendeeMutations = (eventId: string) => {
  const [, createAttendee] = useMutation(CreateAttendeeMutation);
  const [, updateAttendee] = useMutation(UpdateAttendeeMutation);
  const [, approveAttendee] = useMutation(ApproveAttendeeMutation);
  const [, declineAttendee] = useMutation(DeclineAttendeeMutation);
  const [, changeAttendeeGuestlist] = useMutation(
    ChangeAttendeeGuestlistMutation,
  );
  const [, deleteAttendee] = useMutation(DeleteAttendeeMutation);
  const [, restoreAttendee] = useMutation(RestoreAttendeeMutation);
  const [, setCustomFieldValues] = useMutation(
    SetAttendeeCustomFieldValuesMutation,
  );

  return {
    createAttendee: useCallback(
      (input: CreateAttendeeInput) =>
        createAttendee({ eventId, input })
          .then(unwrapMutationPayload((data) => data?.createAttendee))
          .then(refreshNavCounts),
      [createAttendee, eventId],
    ),
    updateAttendee: useCallback(
      (attendeeId: string, input: UpdateAttendeeInput) =>
        updateAttendee({ attendeeId, input }).then(
          unwrapMutationPayload((data) => data?.updateAttendee),
        ),
      [updateAttendee],
    ),
    approveAttendee: useCallback(
      (attendeeId: string, includeItems?: boolean) =>
        approveAttendee({
          attendeeId,
          includeItems: includeItems ?? null,
        }).then(unwrapMutationPayload((data) => data?.approveAttendee)),
      [approveAttendee],
    ),
    declineAttendee: useCallback(
      (attendeeId: string, includeItems?: boolean, reviewNote?: string) =>
        declineAttendee({
          attendeeId,
          includeItems: includeItems ?? null,
          reviewNote: reviewNote ?? null,
        }).then(unwrapMutationPayload((data) => data?.declineAttendee)),
      [declineAttendee],
    ),
    changeAttendeeGuestlist: useCallback(
      (attendeeId: string, guestlistId: string) =>
        changeAttendeeGuestlist({ attendeeId, guestlistId })
          .then(unwrapMutationPayload((data) => data?.changeAttendeeGuestlist))
          .then(refreshNavCounts),
      [changeAttendeeGuestlist],
    ),
    deleteAttendee: useCallback(
      (attendeeId: string) =>
        deleteAttendee({ attendeeId })
          .then(unwrapMutationPayload((data) => data?.deleteAttendee))
          .then(refreshNavCounts),
      [deleteAttendee],
    ),
    restoreAttendee: useCallback(
      (attendeeId: string) =>
        restoreAttendee({ attendeeId })
          .then(unwrapMutationPayload((data) => data?.restoreAttendee))
          .then(refreshNavCounts),
      [restoreAttendee],
    ),
    setAttendeeCustomFieldValues: useCallback(
      (attendeeId: string, input: SetAttendeeCustomFieldValuesInput) =>
        setCustomFieldValues({ attendeeId, input }).then(
          unwrapMutationPayload((data) => data?.setAttendeeCustomFieldValues),
        ),
      [setCustomFieldValues],
    ),
  };
};
