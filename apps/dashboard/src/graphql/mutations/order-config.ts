import { OrderDetailFieldsFragment } from "@/graphql/fragments/order-detail";
import { graphql } from "@/lib/graphql";

/** Order configuration mutations (spec 0032): create, patch-update, draft delete. */
const CreateOrderMutationDocument = graphql(
  `
    mutation CreateOrder($eventId: ID!, $input: CreateOrderInput!) {
      createOrder(eventId: $eventId, input: $input) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const CreateOrderMutation = graphql.persisted<
  typeof CreateOrderMutationDocument
>("CreateOrder", CreateOrderMutationDocument);

const UpdateOrderMutationDocument = graphql(
  `
    mutation UpdateOrder($orderId: ID!, $input: UpdateOrderInput!) {
      updateOrder(orderId: $orderId, input: $input) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const UpdateOrderMutation = graphql.persisted<
  typeof UpdateOrderMutationDocument
>("UpdateOrder", UpdateOrderMutationDocument);

const DeleteOrderMutationDocument = graphql(`
  mutation DeleteOrder($orderId: ID!) {
    deleteOrder(orderId: $orderId)
  }
`);

export const DeleteOrderMutation = graphql.persisted<
  typeof DeleteOrderMutationDocument
>("DeleteOrder", DeleteOrderMutationDocument);
