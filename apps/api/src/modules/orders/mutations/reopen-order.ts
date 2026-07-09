import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { recordOrderActivity } from "../activity";
import { assertOrderTransition } from "../helpers/lifecycle";
import { requireOrderForMutation } from "../helpers/references";
import { toOrderParent } from "../mapper";

export const reopenOrderResolver: NonNullable<
  MutationResolvers["reopenOrder"]
> = async (_parent, { orderId }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.reopen",
  });
  // Never available from closed; the transition table rejects it.
  if (assertOrderTransition(order.status, "sent") === "noop") {
    return toOrderParent(order);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Child statuses are not wiped: the reopened order reads `sent` until the
    // partner resubmits and the package is re-reviewed.
    const row = await repos.orders.update(order.id, {
      status: "sent",
      updatedBy: actorUserId,
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.reopened",
      metadata: { status: { from: order.status, to: "sent" } },
    });
    return row;
  });

  return toOrderParent(updated);
};
