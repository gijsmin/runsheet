import { useQuery } from "urql";
import type { OrderRowFieldsFragment } from "@/graphql/fragments/order-row";
import { OrdersQuery } from "@/graphql/queries/orders";
import type { FragmentOf } from "@/lib/graphql";
import type { OrderStatusValue } from "@/modules/orders/lib/order-presentation";

export type OrderRow = FragmentOf<typeof OrderRowFieldsFragment>;

/**
 * Loads the event's bounded order list. Pauses when the viewer lacks
 * `order.view` (caller passes `pause`); filtering happens client-side on the
 * bounded list.
 */
export const useOrders = ({
  eventId,
  pause,
}: {
  eventId: string;
  pause?: boolean | undefined;
}) => {
  const [result, reexecuteQuery] = useQuery({
    query: OrdersQuery,
    variables: { eventId, filter: null },
    pause: pause === true,
  });

  return {
    orders: result.data?.orders ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};

// Keeps the local OrderStatusValue tuple aligned with the SDL enum.
type AssertOrderStatusMatchesSdl = [
  OrderStatusValue extends OrderRow["status"] ? true : never,
  OrderRow["status"] extends OrderStatusValue ? true : never,
];
const _assertOrderStatus: AssertOrderStatusMatchesSdl = [true, true];
void _assertOrderStatus;
