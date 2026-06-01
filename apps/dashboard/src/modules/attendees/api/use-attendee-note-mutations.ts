import { useCallback } from "react";
import { useMutation } from "urql";
import { AddAttendeeNoteMutation } from "@/graphql/mutations/add-attendee-note";
import { DeleteAttendeeNoteMutation } from "@/graphql/mutations/delete-attendee-note";
import { UpdateAttendeeNoteMutation } from "@/graphql/mutations/update-attendee-note";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type AddAttendeeNoteInput = VariablesOf<
  typeof AddAttendeeNoteMutation
>["input"];
export type UpdateAttendeeNoteInput = VariablesOf<
  typeof UpdateAttendeeNoteMutation
>["input"];

/**
 * Attendee Notes-tab mutations. Each returns the updated `Attendee` (so the
 * drawer's notes collection patches in place) and throws an `AppError` on
 * failure; the consuming surface maps it to `toast.error`.
 */
export const useAttendeeNoteMutations = () => {
  const [, addNote] = useMutation(AddAttendeeNoteMutation);
  const [, updateNote] = useMutation(UpdateAttendeeNoteMutation);
  const [, deleteNote] = useMutation(DeleteAttendeeNoteMutation);

  return {
    addAttendeeNote: useCallback(
      (attendeeId: string, input: AddAttendeeNoteInput) =>
        addNote({ attendeeId, input }).then(
          unwrapMutationPayload((data) => data?.addAttendeeNote),
        ),
      [addNote],
    ),
    updateAttendeeNote: useCallback(
      (noteId: string, input: UpdateAttendeeNoteInput) =>
        updateNote({ noteId, input }).then(
          unwrapMutationPayload((data) => data?.updateAttendeeNote),
        ),
      [updateNote],
    ),
    deleteAttendeeNote: useCallback(
      (noteId: string) =>
        deleteNote({ noteId }).then(
          unwrapMutationPayload((data) => data?.deleteAttendeeNote),
        ),
      [deleteNote],
    ),
  };
};
