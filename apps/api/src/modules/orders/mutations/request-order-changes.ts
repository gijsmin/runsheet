import type { MutationResolvers } from "@generated/resolvers";
import {
  formatOrderDisplayCode,
  requestOrderChangesInputSchema,
} from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { recordOrderActivity } from "../activity";
import { assertOrderTransition } from "../helpers/lifecycle";
import { buildOrderPortalUrl } from "../helpers/portal-url";
import { requireOrderForMutation } from "../helpers/references";
import { declineOrderRows } from "../helpers/review-rows";
import { toOrderParent } from "../mapper";

export const requestOrderChangesResolver: NonNullable<
  MutationResolvers["requestOrderChanges"]
> = async (_parent, { orderId, input }, ctx) => {
  const { order, event, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.request_changes",
  });
  const parsed = parseInput(requestOrderChangesInputSchema, input);
  assertOrderTransition(order.status, "changes_requested");

  const [contacts, partner, accessKey] = await Promise.all([
    ctx.repos.orderContacts.listForOrder(order.id),
    ctx.repos.partners.findById(order.partnerId),
    ctx.repos.orders.getAccessKeyById(order.id),
  ]);
  // Request-changes is only legal after send, so a missing partner or key is
  // an invariant break — fail before any state changes rather than flip the
  // status without notifying the partner.
  if (!partner || !accessKey) {
    throw new ApiError(
      "INTERNAL_SERVER_ERROR",
      "Order is missing its partner or portal key",
    );
  }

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

    // The changes-requested notice goes to the same recipients as the invite
    // (spec 0032 D7), inside the transaction, with token-url body handling.
    const portalUrl = buildOrderPortalUrl(
      env.externalOrigins[0] ?? "",
      accessKey,
    );
    for (const contact of contacts) {
      if (!contact.recipientEmail) continue;
      await enqueueEmail(repos, env.email, {
        to: contact.recipientEmail,
        input: {
          templateKey: "event.order_changes_requested.v1",
          recipientName: contact.recipientName,
          eventName: event.name,
          partnerName: partner.name,
          orderCode: formatOrderDisplayCode(order.displayNumber),
          message: parsed.message,
          fixCount: declinedRows,
          portalUrl,
        },
      });
    }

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
