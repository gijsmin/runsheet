import { useQuery } from "urql";
import {
  OrderAttendeesQuery,
  OrderItemRequestsQuery,
} from "@/graphql/queries/order-review";
import type { ResultOf } from "@/lib/graphql";

type OrderAttendeesPayload = NonNullable<
  ResultOf<typeof OrderAttendeesQuery>["order"]
>;
export type OrderAttendeeRow = OrderAttendeesPayload["attendees"][number];

type OrderItemRequestsPayload = NonNullable<
  ResultOf<typeof OrderItemRequestsQuery>["order"]
>;
export type OrderAttendeeItemRequestRow =
  OrderItemRequestsPayload["attendeeItemRequests"][number];
export type OrderScopedItemRequestRow =
  OrderItemRequestsPayload["orderItemRequests"][number];

/**
 * The order's attendee review rows. `Order.attendees` requires attendee.view —
 * callers pause without the key (the tab shows an access-limited note).
 */
export const useOrderAttendees = ({
  orderId,
  pause,
}: {
  orderId: string;
  pause?: boolean | undefined;
}) => {
  const [result, reexecuteQuery] = useQuery({
    query: OrderAttendeesQuery,
    variables: { orderId },
    pause: pause === true,
  });

  return {
    attendees: result.data?.order?.attendees ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};

/**
 * Both labeled item-request queues (per-person + order-scoped). Requires
 * item.view — callers pause without the key.
 */
export const useOrderItemRequests = ({
  orderId,
  pause,
}: {
  orderId: string;
  pause?: boolean | undefined;
}) => {
  const [result, reexecuteQuery] = useQuery({
    query: OrderItemRequestsQuery,
    variables: { orderId },
    pause: pause === true,
  });

  return {
    attendeeItemRequests: result.data?.order?.attendeeItemRequests ?? [],
    orderItemRequests: result.data?.order?.orderItemRequests ?? [],
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
