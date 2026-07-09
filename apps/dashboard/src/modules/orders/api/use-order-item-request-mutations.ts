import { useCallback } from "react";
import { useMutation } from "urql";
import {
  ApproveOrderItemRequestsMutation,
  DeclineOrderItemRequestsMutation,
  RestoreOrderItemRequestsMutation,
  RevokeOrderItemRequestsMutation,
} from "@/graphql/mutations/order-item-requests";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Order item-request review transitions for both scopes (item.approve;
 * spec 0032). Order-scoped rows never get an issue action — fulfillment is
 * out of scope by design.
 */
export const useOrderItemRequestMutations = () => {
  const [, approve] = useMutation(ApproveOrderItemRequestsMutation);
  const [, decline] = useMutation(DeclineOrderItemRequestsMutation);
  const [, revoke] = useMutation(RevokeOrderItemRequestsMutation);
  const [, restore] = useMutation(RestoreOrderItemRequestsMutation);

  return {
    approveItemRequests: useCallback(
      (orderId: string, assignedItemIds: string[]) =>
        approve({ orderId, assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.approveOrderItemRequests),
        ),
      [approve],
    ),
    declineItemRequests: useCallback(
      (orderId: string, assignedItemIds: string[], reviewNote?: string) =>
        decline({
          orderId,
          assignedItemIds,
          reviewNote: reviewNote ?? null,
        }).then(
          unwrapMutationPayload((data) => data?.declineOrderItemRequests),
        ),
      [decline],
    ),
    revokeItemRequests: useCallback(
      (orderId: string, assignedItemIds: string[]) =>
        revoke({ orderId, assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.revokeOrderItemRequests),
        ),
      [revoke],
    ),
    restoreItemRequests: useCallback(
      (orderId: string, assignedItemIds: string[]) =>
        restore({ orderId, assignedItemIds }).then(
          unwrapMutationPayload((data) => data?.restoreOrderItemRequests),
        ),
      [restore],
    ),
  };
};
