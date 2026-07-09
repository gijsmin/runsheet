import type { MutationResolvers } from "@generated/resolvers";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { recordOrderActivity } from "../activity";
import { buildOrderPortalUrl } from "../helpers/portal-url";
import { requireOrderForMutation } from "../helpers/references";
import { toOrderParent } from "../mapper";

/**
 * Re-sends the portal invite to one order contact (spec 0032 §Emails) — the
 * path for contacts added after send. Refreshes the recipient snapshot from
 * the partner contact, stamps `invite_sent_at`, and enqueues the invite inside
 * the transaction. Gated `order.portal.manage` like every credential action.
 */
export const resendOrderInviteResolver: NonNullable<
  MutationResolvers["resendOrderInvite"]
> = async (_parent, { orderId, orderContactId }, ctx) => {
  const { order, event, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.portal.manage",
  });
  if (order.status === "draft" || order.status === "closed") {
    throw new ApiError(
      "INVALID_INPUT",
      "Invites can only be sent for orders that are live in the portal",
    );
  }

  const contact = await ctx.repos.orderContacts.findById(orderContactId);
  if (!contact || contact.orderId !== order.id) {
    throw new ApiError("NOT_FOUND", "Order contact not found");
  }
  const [source, partner, accessKey] = await Promise.all([
    ctx.repos.partnerContacts.findById(contact.partnerContactId),
    ctx.repos.partners.findById(order.partnerId),
    ctx.repos.orders.getAccessKeyById(order.id),
  ]);
  if (!partner || !accessKey) {
    throw new ApiError(
      "INVALID_INPUT",
      "This order has no portal link yet — send the order first",
    );
  }
  const recipientEmail = source?.email ?? contact.recipientEmail;
  if (!recipientEmail) {
    throw new ApiError(
      "INVALID_INPUT",
      "This contact has no email address to send the invite to",
    );
  }

  const displayCode = formatOrderDisplayCode(order.displayNumber);
  await ctx.db.transaction(async ({ repos }) => {
    const snapshot = await repos.orderContacts.update(contact.id, {
      recipientName: source
        ? [source.firstName, source.lastName].filter(Boolean).join(" ")
        : contact.recipientName,
      recipientEmail,
      inviteSentAt: new Date(),
    });
    await enqueueEmail(repos, env.email, {
      to: recipientEmail,
      input: {
        templateKey: "event.order_invite.v1",
        recipientName: snapshot.recipientName,
        eventName: event.name,
        partnerName: partner.name,
        orderCode: displayCode,
        deadlineAt: order.deadlineAt,
        instructions: order.instructions,
        portalUrl: buildOrderPortalUrl(env.externalOrigins[0] ?? "", accessKey),
      },
    });
    await recordOrderActivity(repos, {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: displayCode,
      type: "order.invite_sent",
      metadata: { recipient_count: 1, resend: true },
    });
  });

  return toOrderParent(order);
};
