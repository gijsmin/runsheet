import { useCallback } from "react";
import { useMutation } from "urql";
import { AddAttendeeRemarkMutation } from "@/graphql/mutations/add-attendee-remark";
import { DeleteAttendeeRemarkMutation } from "@/graphql/mutations/delete-attendee-remark";
import { UpdateAttendeeRemarkMutation } from "@/graphql/mutations/update-attendee-remark";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type CreateAttendeeRemarkInput = VariablesOf<
  typeof AddAttendeeRemarkMutation
>["input"];
export type UpdateAttendeeRemarkInput = VariablesOf<
  typeof UpdateAttendeeRemarkMutation
>["input"];

/**
 * Attendee Notes-tab mutations. Each returns the updated `Attendee` (so the
 * drawer's notes collection patches in place) and throws an `AppError` on
 * failure; the consuming surface maps it to `toast.error`.
 */
export const useAttendeeRemarkMutations = () => {
  const [, addNote] = useMutation(AddAttendeeRemarkMutation);
  const [, updateNote] = useMutation(UpdateAttendeeRemarkMutation);
  const [, deleteNote] = useMutation(DeleteAttendeeRemarkMutation);

  return {
    createAttendeeRemark: useCallback(
      (attendeeId: string, input: CreateAttendeeRemarkInput) =>
        addNote({ attendeeId, input }).then(
          unwrapMutationPayload((data) => data?.createAttendeeRemark),
        ),
      [addNote],
    ),
    updateAttendeeRemark: useCallback(
      (remarkId: string, input: UpdateAttendeeRemarkInput) =>
        updateNote({ remarkId, input }).then(
          unwrapMutationPayload((data) => data?.updateAttendeeRemark),
        ),
      [updateNote],
    ),
    deleteAttendeeRemark: useCallback(
      (remarkId: string) =>
        deleteNote({ remarkId }).then(
          unwrapMutationPayload((data) => data?.deleteAttendeeRemark),
        ),
      [deleteNote],
    ),
  };
};
