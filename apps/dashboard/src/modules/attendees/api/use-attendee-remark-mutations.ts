import { useCallback } from "react";
import { useMutation } from "urql";
import { CreateAttendeeRemarkMutation } from "@/graphql/mutations/create-attendee-remark";
import { DeleteAttendeeRemarkMutation } from "@/graphql/mutations/delete-attendee-remark";
import { UpdateAttendeeRemarkMutation } from "@/graphql/mutations/update-attendee-remark";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type CreateAttendeeRemarkInput = VariablesOf<
  typeof CreateAttendeeRemarkMutation
>["input"];
export type UpdateAttendeeRemarkInput = VariablesOf<
  typeof UpdateAttendeeRemarkMutation
>["input"];

/**
 * Attendee Remarks-tab mutations. Each returns the updated `Attendee` (so the
 * detail page's remarks collection patches in place) and throws an `AppError` on
 * failure; the consuming surface maps it to `toast.error`.
 */
export const useAttendeeRemarkMutations = () => {
  const [, addRemark] = useMutation(CreateAttendeeRemarkMutation);
  const [, updateRemark] = useMutation(UpdateAttendeeRemarkMutation);
  const [, deleteRemark] = useMutation(DeleteAttendeeRemarkMutation);

  return {
    createAttendeeRemark: useCallback(
      (attendeeId: string, input: CreateAttendeeRemarkInput) =>
        addRemark({ attendeeId, input }).then(
          unwrapMutationPayload((data) => data?.createAttendeeRemark),
        ),
      [addRemark],
    ),
    updateAttendeeRemark: useCallback(
      (remarkId: string, input: UpdateAttendeeRemarkInput) =>
        updateRemark({ remarkId, input }).then(
          unwrapMutationPayload((data) => data?.updateAttendeeRemark),
        ),
      [updateRemark],
    ),
    deleteAttendeeRemark: useCallback(
      (remarkId: string) =>
        deleteRemark({ remarkId }).then(
          unwrapMutationPayload((data) => data?.deleteAttendeeRemark),
        ),
      [deleteRemark],
    ),
  };
};
