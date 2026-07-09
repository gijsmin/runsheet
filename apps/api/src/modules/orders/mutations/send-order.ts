import type { MutationResolvers } from "@generated/resolvers";
import type { OrderContact } from "@runsheet/database";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { enqueueEmail } from "@/modules/email/outbox/enqueue";
import { recordOrderActivity } from "../activity";
import { storeFreshAccessKey } from "../helpers/access-key";
import { assertOrderTransition } from "../helpers/lifecycle";
import { assertPortalFieldCoverage } from "../helpers/portal-field-coverage";
import { buildOrderPortalUrl } from "../helpers/portal-url";
import { requireOrderForMutation } from "../helpers/references";
import { assertSelectableOrderTemplate } from "../helpers/template-selection";
import { toOrderParent } from "../mapper";

export const sendOrderResolver: NonNullable<
  MutationResolvers["sendOrder"]
> = async (_parent, { orderId }, ctx) => {
  const { order, event, actorUserId } = await requireOrderForMutation(ctx, {
    orderId,
    requiredKey: "order.send",
  });
  if (order.status !== "draft") {
    throw new ApiError("INVALID_INPUT", "Only draft orders can be sent");
  }
  assertOrderTransition(order.status, "sent");

  // Gate 1 — recipients: at least one selected contact with an email.
  const contacts = await ctx.repos.orderContacts.listForOrder(order.id);
  const partnerContacts = await ctx.repos.partnerContacts.findByIds({
    ids: contacts.map((row) => row.partnerContactId),
  });
  const partnerContactsById = new Map(
    partnerContacts.map((row) => [row.id, row]),
  );
  const recipients = contacts.filter(
    (row) =>
      (partnerContactsById.get(row.partnerContactId)?.email ?? null) !== null,
  );
  if (recipients.length === 0) {
    throw new ApiError(
      "INVALID_INPUT",
      "Select at least one contact with an email address before sending this order",
    );
  }

  // Gate 2 — template: selected, same-event, active, type order_page (07 adds
  // the required-blocks re-validation to this helper).
  if (!order.portalTemplateId) {
    throw new ApiError(
      "INVALID_INPUT",
      "Select an order page template before sending this order",
    );
  }
  await assertSelectableOrderTemplate(ctx.repos, {
    templateId: order.portalTemplateId,
    eventId: order.eventId,
  });

  // Gate 3 — portal-field coverage (D10).
  const access = await ctx.repos.orderGuestlistAccess.listForOrder(order.id);
  const guestlists = await ctx.repos.guestlists.findByIds({
    ids: access.map((row) => row.guestlistId),
  });
  await assertPortalFieldCoverage(
    ctx.repos,
    guestlists.filter((row) => row.deletedAt === null),
  );

  const partner = await ctx.repos.partners.findById(order.partnerId);
  if (!partner) throw new ApiError("NOT_FOUND", "Partner not found");

  const displayCode = formatOrderDisplayCode(order.displayNumber);
  const updated = await ctx.db.transaction(async ({ repos }) => {
    const accessKey = await storeFreshAccessKey(repos, {
      orderId: order.id,
      actorUserId,
    });
    const row = await repos.orders.update(order.id, {
      status: "sent",
      portalActive: true,
      updatedBy: actorUserId,
    });

    const portalUrl = buildOrderPortalUrl(
      env.externalOrigins[0] ?? "",
      accessKey,
    );
    const sentAt = new Date();
    for (const contact of contacts) {
      const source = partnerContactsById.get(contact.partnerContactId);
      const snapshot: OrderContact = await repos.orderContacts.update(
        contact.id,
        {
          recipientName: source
            ? [source.firstName, source.lastName].filter(Boolean).join(" ")
            : contact.recipientName,
          recipientEmail: source?.email ?? contact.recipientEmail,
          ...(source?.email ? { inviteSentAt: sentAt } : {}),
        },
      );
      if (!snapshot.recipientEmail) continue;
      await enqueueEmail(repos, env.email, {
        to: snapshot.recipientEmail,
        input: {
          templateKey: "event.order_invite.v1",
          recipientName: snapshot.recipientName,
          eventName: event.name,
          partnerName: partner.name,
          orderCode: displayCode,
          deadlineAt: order.deadlineAt,
          instructions: order.instructions,
          portalUrl,
        },
      });
    }

    const base = {
      workspaceId: order.workspaceId,
      eventId: order.eventId,
      actorUserId,
      orderId: order.id,
      orderDisplayCode: displayCode,
    } as const;
    await recordOrderActivity(repos, {
      ...base,
      type: "order.invite_sent",
      metadata: { recipient_count: recipients.length },
    });
    return row;
  });

  return toOrderParent(updated);
};
