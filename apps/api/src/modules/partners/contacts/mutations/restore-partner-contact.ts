import type { MutationResolvers } from "@generated/resolvers";
import { recordPartnerContactUpdated } from "../../activity";
import { requireContactAccess } from "../../helpers/access";
import { assertPartnerEditable } from "../../helpers/assertions";
import { toPartnerContactParent } from "../mapper";

/** `restorePartnerContact(contactId)`: idempotent restore; does not auto-restore primary; records a status delta. */
export const restorePartnerContactResolver: NonNullable<
  MutationResolvers["restorePartnerContact"]
> = async (_parent, { contactId }, ctx) => {
  const { contact, partner, access } = await requireContactAccess(
    ctx,
    contactId,
    "partner.contacts.restore",
  );
  assertPartnerEditable(partner);
  if (contact.status === "active") {
    return toPartnerContactParent(contact);
  }
  const actorUserId = access.membership.userId;

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Does not touch is_primary: it stays false (cleared on archive), keeping
    // zero-primary valid. No separate restore activity type is invented.
    const row = await repos.partnerContacts.transitionStatus({
      id: contactId,
      fromStatus: "archived",
      toStatus: "active",
      archivedAt: null,
      updatedByUserId: actorUserId,
    });
    if (!row) {
      return (await repos.partnerContacts.findById(contactId)) ?? contact;
    }
    await recordPartnerContactUpdated(repos, {
      workspaceId: partner.workspaceId,
      actorUserId,
      partnerId: partner.id,
      partnerName: partner.name,
      contactId,
      statusChange: { from: "archived", to: "active" },
    });
    return row;
  });

  return toPartnerContactParent(updated);
};
