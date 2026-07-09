import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { recordOrderActivity } from "../activity";
import { assertOrderTransition } from "../helpers/lifecycle";
import { requireOrderForMutation } from "../helpers/references";
import { toOrderParent } from "../mapper";

export const closeOrderResolver: NonNullable<
  MutationResolvers["closeOrder"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.close",
  });
  if (assertOrderTransition(order.status, "closed") === "noop") {
    return toOrderParent(order);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.orders.update(order.id, {
      status: "closed",
      closedAt: new Date(),
      portalActive: false,
      updatedBy: actorUserId,
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.closed",
    });
    return row;
  });

  return toOrderParent(updated);
};
