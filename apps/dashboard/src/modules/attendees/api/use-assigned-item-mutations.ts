import { useCallback } from "react";
import { useMutation } from "urql";
import { AssignItemMutation } from "@/graphql/mutations/assign-item";
import { RemoveAssignedItemMutation } from "@/graphql/mutations/remove-assigned-item";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type AssignItemInput = VariablesOf<typeof AssignItemMutation>["input"];

/**
 * Internal item assign/remove (Overview assigned-items section) — `0029`
 * foundation only, no issuing. Each returns the updated `Attendee` (so the
 * assigned-items collection patches in place) and throws an `AppError` on
 * failure; the consuming surface maps it to `toast.error`.
 */
export const useAssignedItemMutations = () => {
  const [, assignItem] = useMutation(AssignItemMutation);
  const [, removeAssignedItem] = useMutation(RemoveAssignedItemMutation);

  return {
    assignItem: useCallback(
      (attendeeId: string, input: AssignItemInput) =>
        assignItem({ attendeeId, input }).then(
          unwrapMutationPayload((data) => data?.assignItem),
        ),
      [assignItem],
    ),
    removeAssignedItem: useCallback(
      (assignedItemId: string) =>
        removeAssignedItem({ assignedItemId }).then(
          unwrapMutationPayload((data) => data?.removeAssignedItem),
        ),
      [removeAssignedItem],
    ),
  };
};
