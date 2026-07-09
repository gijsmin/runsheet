import { useCallback } from "react";
import { useMutation } from "urql";
import {
  CreateOrderMutation,
  DeleteOrderMutation,
  UpdateOrderMutation,
} from "@/graphql/mutations/order-config";
import {
  ApproveOrderMutation,
  CloseOrderMutation,
  DeclineOrderMutation,
  ReopenOrderMutation,
  RequestOrderChangesMutation,
  SendOrderMutation,
} from "@/graphql/mutations/order-lifecycle";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type CreateOrderInput = VariablesOf<typeof CreateOrderMutation>["input"];
export type UpdateOrderInput = VariablesOf<typeof UpdateOrderMutation>["input"];
export type RequestOrderChangesInput = VariablesOf<
  typeof RequestOrderChangesMutation
>["input"];

/**
 * Order configuration + lifecycle mutations (spec 0032). Each resolves to the
 * updated `Order` and throws an `AppError` on failure via
 * `unwrapMutationPayload`; consuming surfaces map errors to inline
 * alerts/toasts and refetch explicitly (persisted ops bypass document-cache
 * invalidation).
 */
export const useOrderMutations = () => {
  const [, createOrder] = useMutation(CreateOrderMutation);
  const [, updateOrder] = useMutation(UpdateOrderMutation);
  const [, deleteOrder] = useMutation(DeleteOrderMutation);
  const [, sendOrder] = useMutation(SendOrderMutation);
  const [, approveOrder] = useMutation(ApproveOrderMutation);
  const [, declineOrder] = useMutation(DeclineOrderMutation);
  const [, requestOrderChanges] = useMutation(RequestOrderChangesMutation);
  const [, reopenOrder] = useMutation(ReopenOrderMutation);
  const [, closeOrder] = useMutation(CloseOrderMutation);

  return {
    createOrder: useCallback(
      (eventId: string, input: CreateOrderInput) =>
        createOrder({ eventId, input }).then(
          unwrapMutationPayload((data) => data?.createOrder),
        ),
      [createOrder],
    ),
    updateOrder: useCallback(
      (orderId: string, input: UpdateOrderInput) =>
        updateOrder({ orderId, input }).then(
          unwrapMutationPayload((data) => data?.updateOrder),
        ),
      [updateOrder],
    ),
    deleteOrder: useCallback(
      (orderId: string) =>
        deleteOrder({ orderId }).then(
          unwrapMutationPayload((data) => data?.deleteOrder),
        ),
      [deleteOrder],
    ),
    sendOrder: useCallback(
      (orderId: string) =>
        sendOrder({ orderId }).then(
          unwrapMutationPayload((data) => data?.sendOrder),
        ),
      [sendOrder],
    ),
    approveOrder: useCallback(
      (orderId: string) =>
        approveOrder({ orderId }).then(
          unwrapMutationPayload((data) => data?.approveOrder),
        ),
      [approveOrder],
    ),
    declineOrder: useCallback(
      (orderId: string) =>
        declineOrder({ orderId }).then(
          unwrapMutationPayload((data) => data?.declineOrder),
        ),
      [declineOrder],
    ),
    requestOrderChanges: useCallback(
      (orderId: string, input: RequestOrderChangesInput) =>
        requestOrderChanges({ orderId, input }).then(
          unwrapMutationPayload((data) => data?.requestOrderChanges),
        ),
      [requestOrderChanges],
    ),
    reopenOrder: useCallback(
      (orderId: string) =>
        reopenOrder({ orderId }).then(
          unwrapMutationPayload((data) => data?.reopenOrder),
        ),
      [reopenOrder],
    ),
    closeOrder: useCallback(
      (orderId: string) =>
        closeOrder({ orderId }).then(
          unwrapMutationPayload((data) => data?.closeOrder),
        ),
      [closeOrder],
    ),
  };
};
