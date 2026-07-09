import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { recordOrderActivity } from "../activity";
import { requireOrderForMutation } from "../helpers/references";
import { toOrderParent } from "../mapper";

export const revokeOrderPortalResolver: NonNullable<
  MutationResolvers["revokeOrderPortal"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.portal.manage",
  });
  if (!order.portalActive) return toOrderParent(order);

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Revocation cuts access without changing the key (spec 0032 D2);
    // regeneration is the way to hand out a working link again.
    const row = await repos.orders.update(order.id, {
      portalActive: false,
      updatedBy: actorUserId,
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.portal_revoked",
    });
    return row;
  });

  return toOrderParent(updated);
};
