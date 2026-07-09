import { OrderDetailFieldsFragment } from "@/graphql/fragments/order-detail";
import { graphql } from "@/lib/graphql";

/** Single order detail (spec 0032). Requires order.view. */
const OrderDetailQueryDocument = graphql(
  `
    query OrderDetail($id: ID!) {
      order(id: $id) {
        ...OrderDetailFields
      }
    }
  `,
  [OrderDetailFieldsFragment],
);

export const OrderDetailQuery = graphql.persisted<
  typeof OrderDetailQueryDocument
>("OrderDetail", OrderDetailQueryDocument);
