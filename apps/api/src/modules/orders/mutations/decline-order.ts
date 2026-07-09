import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { recordOrderActivity } from "../activity";
import { assertOrderTransition } from "../helpers/lifecycle";
import { requireOrderForMutation } from "../helpers/references";
import { toOrderParent } from "../mapper";

export const declineOrderResolver: NonNullable<
  MutationResolvers["declineOrder"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.decline",
  });
  if (assertOrderTransition(order.status, "declined") === "noop") {
    return toOrderParent(order);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Whole-package rejection; children keep their statuses (no cascade).
    const row = await repos.orders.update(order.id, {
      status: "declined",
      declinedAt: new Date(),
      updatedBy: actorUserId,
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.declined",
    });
    return row;
  });

  return toOrderParent(updated);
};
