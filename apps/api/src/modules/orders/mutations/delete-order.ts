import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { recomputeOverLimit } from "@/modules/billing/entitlements";
import { recordOrderActivity } from "../activity";
import { requireOrderForMutation } from "../helpers/references";

export const deleteOrderResolver: NonNullable<
  MutationResolvers["deleteOrder"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.delete",
  });
  if (order.status !== "draft") {
    throw new ApiError("INVALID_INPUT", "Only draft orders can be deleted");
  }

  await ctx.db.transaction(async ({ repos }) => {
    await repos.orders.softDelete({ id: order.id, updatedBy: actorUserId });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.deleted",
    });
    await recomputeOverLimit(repos, order.workspaceId);
  });

  return true;
};
