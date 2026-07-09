import { OrderDetailFieldsFragment } from "@/graphql/fragments/order-detail";
import { graphql } from "@/lib/graphql";

/**
 * Batch order item-request review transitions (both scopes; spec 0032), all
 * gated by item.approve. Order-scoped rows have no issue action by design.
 */
const ApproveOrderItemRequestsMutationDocument = graphql(
  `
    mutation ApproveOrderItemRequests($orderId: ID!, $assignedItemIds: [ID!]!) {
      approveOrderItemRequests(
        orderId: $orderId
        assignedItemIds: $assignedItemIds
      ) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const ApproveOrderItemRequestsMutation = graphql.persisted<
  typeof ApproveOrderItemRequestsMutationDocument
>("ApproveOrderItemRequests", ApproveOrderItemRequestsMutationDocument);

const DeclineOrderItemRequestsMutationDocument = graphql(
  `
    mutation DeclineOrderItemRequests(
      $orderId: ID!
      $assignedItemIds: [ID!]!
      $reviewNote: String
    ) {
      declineOrderItemRequests(
        orderId: $orderId
        assignedItemIds: $assignedItemIds
        reviewNote: $reviewNote
      ) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const DeclineOrderItemRequestsMutation = graphql.persisted<
  typeof DeclineOrderItemRequestsMutationDocument
>("DeclineOrderItemRequests", DeclineOrderItemRequestsMutationDocument);

const RevokeOrderItemRequestsMutationDocument = graphql(
  `
    mutation RevokeOrderItemRequests($orderId: ID!, $assignedItemIds: [ID!]!) {
      revokeOrderItemRequests(
        orderId: $orderId
        assignedItemIds: $assignedItemIds
      ) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const RevokeOrderItemRequestsMutation = graphql.persisted<
  typeof RevokeOrderItemRequestsMutationDocument
>("RevokeOrderItemRequests", RevokeOrderItemRequestsMutationDocument);

const RestoreOrderItemRequestsMutationDocument = graphql(
  `
    mutation RestoreOrderItemRequests($orderId: ID!, $assignedItemIds: [ID!]!) {
      restoreOrderItemRequests(
        orderId: $orderId
        assignedItemIds: $assignedItemIds
      ) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const RestoreOrderItemRequestsMutation = graphql.persisted<
  typeof RestoreOrderItemRequestsMutationDocument
>("RestoreOrderItemRequests", RestoreOrderItemRequestsMutationDocument);
