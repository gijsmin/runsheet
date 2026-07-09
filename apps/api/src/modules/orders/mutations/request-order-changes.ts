import type { MutationResolvers } from "@generated/resolvers";
import {
  formatOrderDisplayCode,
  requestOrderChangesInputSchema,
} from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { recordOrderActivity } from "../activity";
import { assertOrderTransition } from "../helpers/lifecycle";
import { requireOrderForMutation } from "../helpers/references";
import { declineOrderRows } from "../helpers/review-rows";
import { toOrderParent } from "../mapper";

export const requestOrderChangesResolver: NonNullable<
  MutationResolvers["requestOrderChanges"]
> = async (_parent, { orderId, input }, ctx) => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.request_changes",
  });
  const parsed = parseInput(requestOrderChangesInputSchema, input);
  assertOrderTransition(order.status, "changes_requested");

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const declinedRows = await declineOrderRows(
      repos,
      {
        workspaceId: order.workspaceId,
        eventId: order.eventId,
        orderId: order.id,
        actorUserId,
      },
      {
        attendeeRows: parsed.declineAttendeeRows,
        itemRows: parsed.declineItemRows,
      },
    );

    const row = await repos.orders.update(order.id, {
      status: "changes_requested",
      changesRequestedMessage: parsed.message,
      updatedBy: actorUserId,
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: formatOrderDisplayCode(order.displayNumber),
      type: "order.changes_requested",
      metadata: {
        message: { changed: true },
        declined_rows: declinedRows,
      },
    });
    return row;
  });

  return toOrderParent(updated);
};
