import { useQuery } from "urql";
import { OrderDetailQuery } from "@/graphql/queries/order";
import type { ResultOf } from "@/lib/graphql";

export type OrderDetailRecord = NonNullable<
  ResultOf<typeof OrderDetailQuery>["order"]
>;

/** Loads one order's detail. Pauses when the viewer lacks `order.view`. */
export const useOrder = ({
  orderId,
  pause,
}: {
  orderId: string;
  pause?: boolean | undefined;
}) => {
  const [result, reexecuteQuery] = useQuery({
    query: OrderDetailQuery,
    variables: { id: orderId },
    pause: pause === true,
  });

  return {
    order: result.data?.order ?? null,
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
