import type { QueryResolvers } from "@generated/resolvers";
import { requireOrder } from "../helpers/references";
import { toOrderParent } from "../mapper";

export const orderResolver: NonNullable<QueryResolvers["order"]> = async (
  _parent,
  { id },
  ctx,
) => {
  const { order } = await requireOrder(ctx, {
    orderId: id,
    requiredKey: "order.view",
  });
  return toOrderParent(order);
};
