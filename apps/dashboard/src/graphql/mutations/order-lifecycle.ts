import { OrderDetailFieldsFragment } from "@/graphql/fragments/order-detail";
import { graphql } from "@/lib/graphql";

/**
 * Order lifecycle mutations (spec 0032 §State Transitions). Every action is
 * permission-gated server-side; the dashboard's disabled-reasons are
 * convenience only.
 */
const SendOrderMutationDocument = graphql(
  `
    mutation SendOrder($orderId: ID!) {
      sendOrder(orderId: $orderId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const SendOrderMutation = graphql.persisted<
  typeof SendOrderMutationDocument
>("SendOrder", SendOrderMutationDocument);

const ApproveOrderMutationDocument = graphql(
  `
    mutation ApproveOrder($orderId: ID!) {
      approveOrder(orderId: $orderId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const ApproveOrderMutation = graphql.persisted<
  typeof ApproveOrderMutationDocument
>("ApproveOrder", ApproveOrderMutationDocument);

const DeclineOrderMutationDocument = graphql(
  `
    mutation DeclineOrder($orderId: ID!) {
      declineOrder(orderId: $orderId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const DeclineOrderMutation = graphql.persisted<
  typeof DeclineOrderMutationDocument
>("DeclineOrder", DeclineOrderMutationDocument);

const RequestOrderChangesMutationDocument = graphql(
  `
    mutation RequestOrderChanges(
      $orderId: ID!
      $input: RequestOrderChangesInput!
    ) {
      requestOrderChanges(orderId: $orderId, input: $input) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const RequestOrderChangesMutation = graphql.persisted<
  typeof RequestOrderChangesMutationDocument
>("RequestOrderChanges", RequestOrderChangesMutationDocument);

const ReopenOrderMutationDocument = graphql(
  `
    mutation ReopenOrder($orderId: ID!) {
      reopenOrder(orderId: $orderId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const ReopenOrderMutation = graphql.persisted<
  typeof ReopenOrderMutationDocument
>("ReopenOrder", ReopenOrderMutationDocument);

const CloseOrderMutationDocument = graphql(
  `
    mutation CloseOrder($orderId: ID!) {
      closeOrder(orderId: $orderId) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const CloseOrderMutation = graphql.persisted<
  typeof CloseOrderMutationDocument
>("CloseOrder", CloseOrderMutationDocument);
