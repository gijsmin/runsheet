import { OrderRowFieldsFragment } from "@/graphql/fragments/order-row";
import { graphql } from "@/lib/graphql";

/** Event-scoped order list (bounded; spec 0032). Requires order.view. */
const OrdersQueryDocument = graphql(
  `
    query Orders($eventId: ID!, $filter: OrdersFilter) {
      orders(eventId: $eventId, filter: $filter) {
        ...OrderRowFields
      }
    }
  `,
  [OrderRowFieldsFragment],
);

export const OrdersQuery = graphql.persisted<typeof OrdersQueryDocument>(
  "Orders",
  OrdersQueryDocument,
);
