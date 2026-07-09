import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { recordOrderActivity } from "../activity";
import { getOrderChildCounts } from "../helpers/allocation";
import {
  assertOrderTransition,
  buildApproveBlockedReason,
} from "../helpers/lifecycle";
import { requireOrderForMutation } from "../helpers/references";
import { toOrderParent } from "../mapper";

export const approveOrderResolver: NonNullable<
  MutationResolvers["approveOrder"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.approve",
  });
  if (assertOrderTransition(order.status, "approved") === "noop") {
    return toOrderParent(order);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Strict approve (spec 0032 D5): zero pending children across attendee
    // rows and both item-request scopes. Approval never cascades to children.
    const counts = await getOrderChildCounts(repos, order.id);
    const pendingItems = counts.pendingAttendeeItems + counts.pendingOrderItems;
    if (counts.pendingAttendees > 0 || pendingItems > 0) {
      throw new ApiError(
        "INVALID_INPUT",
        buildApproveBlockedReason({
          pendingAttendees: counts.pendingAttendees,
          pendingItemRequests: pendingItems,
        }),
      );
    }

    const row = await repos.orders.update(order.id, {
      status: "approved",
      approvedAt: new Date(),
      updatedBy: actorUserId,
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.approved",
    });
    return row;
  });

  return toOrderParent(updated);
};
