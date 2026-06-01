import type { MutationResolvers } from "@generated/resolvers";
import { recordPartnerContactUpdated } from "../../activity";
import { requireContactAccess } from "../../helpers/access";
import {
  assertContactCanBecomePrimary,
  assertPartnerEditable,
} from "../../helpers/assertions";
import { toPartnerContactParent } from "../mapper";
import { setPrimaryContact } from "./primary-contact";

/** `setPrimaryPartnerContact(contactId)`: makes one active contact the sole primary; rejected on archived partners/contacts. */
export const setPrimaryPartnerContactResolver: NonNullable<
  MutationResolvers["setPrimaryPartnerContact"]
> = async (_parent, { contactId }, ctx) => {
  const { contact, partner, access } = await requireContactAccess(
    ctx,
    contactId,
    "partner.contacts.update",
  );
  assertPartnerEditable(partner);
  assertContactCanBecomePrimary(contact);
  if (contact.isPrimary) {
    return toPartnerContactParent(contact);
  }
  const actorUserId = access.membership.userId;
  const partnerId = partner.id;

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Clear the previous primary, then set this one, inside one transaction;
    // the partial unique index is the concurrency backstop.
    await repos.partnerContacts.clearPrimaryForPartner({
      partnerId,
      updatedByUserId: actorUserId,
    });
    const row = await setPrimaryContact(repos, {
      id: contactId,
      updatedByUserId: actorUserId,
    });
    await recordPartnerContactUpdated(repos, {
      workspaceId: partner.workspaceId,
      actorUserId,
      partnerId,
      partnerName: partner.name,
      contactId,
      primaryChange: { from: false, to: true },
    });
    return row;
  });

  return toPartnerContactParent(updated);
};
