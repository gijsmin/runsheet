import { useCallback } from "react";
import { useMutation } from "urql";
import { AssignItemMutation } from "@/graphql/mutations/assign-item";
import {
  IssueAssignedItemsMutation,
  UndoIssueAssignedItemsMutation,
} from "@/graphql/mutations/assigned-item-issuing";
import {
  ApproveAssignedItemsMutation,
  DeclineAssignedItemsMutation,
  RestoreAssignedItemsMutation,
  RevokeAssignedItemsMutation,
} from "@/graphql/mutations/assigned-item-status";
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
  const [, approveAssignedItems] = useMutation(ApproveAssignedItemsMutation);
  const [, declineAssignedItems] = useMutation(DeclineAssignedItemsMutation);
  const [, revokeAssignedItems] = useMutation(RevokeAssignedItemsMutation);
  const [, restoreAssignedItems] = useMutation(RestoreAssignedItemsMutation);
  const [, issueAssignedItems] = useMutation(IssueAssignedItemsMutation);
  const [, undoIssueAssignedItems] = useMutation(
    UndoIssueAssignedItemsMutation,
  );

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
    approveAssignedItems: useCallback(
      (assignedItemIds: string[]) =>
        approveAssignedItems({ assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.approveAssignedItems),
        ),
      [approveAssignedItems],
    ),
    declineAssignedItems: useCallback(
      (assignedItemIds: string[]) =>
        declineAssignedItems({ assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.declineAssignedItems),
        ),
      [declineAssignedItems],
    ),
    revokeAssignedItems: useCallback(
      (assignedItemIds: string[]) =>
        revokeAssignedItems({ assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.revokeAssignedItems),
        ),
      [revokeAssignedItems],
    ),
    restoreAssignedItems: useCallback(
      (assignedItemIds: string[]) =>
        restoreAssignedItems({ assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.restoreAssignedItems),
        ),
      [restoreAssignedItems],
    ),
    issueAssignedItems: useCallback(
      (assignedItemIds: string[]) =>
        issueAssignedItems({ assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.issueAssignedItems),
        ),
      [issueAssignedItems],
    ),
    undoIssueAssignedItems: useCallback(
      (assignedItemIds: string[]) =>
        undoIssueAssignedItems({ assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.undoIssueAssignedItems),
        ),
      [undoIssueAssignedItems],
    ),
  };
};
