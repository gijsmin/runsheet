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
 * Attendee-level lifecycle/CRUD mutations. Each resolves to the updated
 * `Attendee` (so the normalized cache patches the detail + list rows) and
 * throws an `AppError` on failure via `unwrapMutationPayload`; the consuming
 * surface (Tasks 10–14) maps it to `toast.error` and triggers the list/activity
 * refetch. List/detail cache invalidation is declared in `urql-client.ts`.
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
        createAttendee({ eventId, input }).then(
          unwrapMutationPayload((data) => data?.createAttendee),
        ),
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
      (attendeeId: string) =>
        approveAttendee({ attendeeId }).then(
          unwrapMutationPayload((data) => data?.approveAttendee),
        ),
      [approveAttendee],
    ),
    declineAttendee: useCallback(
      (attendeeId: string) =>
        declineAttendee({ attendeeId }).then(
          unwrapMutationPayload((data) => data?.declineAttendee),
        ),
      [declineAttendee],
    ),
    changeAttendeeGuestlist: useCallback(
      (attendeeId: string, guestlistId: string) =>
        changeAttendeeGuestlist({ attendeeId, guestlistId }).then(
          unwrapMutationPayload((data) => data?.changeAttendeeGuestlist),
        ),
      [changeAttendeeGuestlist],
    ),
    deleteAttendee: useCallback(
      (attendeeId: string) =>
        deleteAttendee({ attendeeId }).then(
          unwrapMutationPayload((data) => data?.deleteAttendee),
        ),
      [deleteAttendee],
    ),
    restoreAttendee: useCallback(
      (attendeeId: string) =>
        restoreAttendee({ attendeeId }).then(
          unwrapMutationPayload((data) => data?.restoreAttendee),
        ),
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
