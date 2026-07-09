import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { recordOrderActivity } from "../activity";
import { storeFreshAccessKey } from "../helpers/access-key";
import { requireOrderForMutation } from "../helpers/references";
import { toOrderParent } from "../mapper";

export const regenerateOrderAccessKeyResolver: NonNullable<
  MutationResolvers["regenerateOrderAccessKey"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.portal.manage",
  });
  const currentKey = await ctx.repos.orders.getAccessKeyById(order.id);
  if (!currentKey) {
    throw new ApiError(
      "INVALID_INPUT",
      "This order has no portal link yet — send the order first",
    );
  }
  if (order.status === "closed") {
    throw new ApiError("INVALID_INPUT", "Closed orders cannot be edited");
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Issuing a fresh link re-activates a revoked portal by design.
    await storeFreshAccessKey(repos, { orderId: order.id, actorUserId });
    const row = await repos.orders.update(order.id, {
      portalActive: true,
      updatedBy: actorUserId,
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.access_key_regenerated",
    });
    return row;
  });

  return toOrderParent(updated);
};
