import type { MutationResolvers } from "@generated/resolvers";
import { recordPartnerContactArchived } from "../../activity";
import { requireContactAccess } from "../../helpers/access";
import { assertPartnerEditable } from "../../helpers/assertions";
import { toPartnerContactParent } from "../mapper";

/** `archivePartnerContact(contactId)`: idempotent archive that always clears `is_primary`; rejected on archived partners. */
export const archivePartnerContactResolver: NonNullable<
  MutationResolvers["archivePartnerContact"]
> = async (_parent, { contactId }, ctx) => {
  const { contact, partner, access } = await requireContactAccess(
    ctx,
    contactId,
    "partner.contacts.archive",
  );
  assertPartnerEditable(partner);
  if (contact.status === "archived") {
    return toPartnerContactParent(contact);
  }
  const actorUserId = access.membership.userId;

  const updated = await ctx.db.transaction(async ({ repos }) => {
    // Clear primary on archive: keeps zero-primary valid and avoids a
    // partial-unique-index conflict on a later restore.
    const row = await repos.partnerContacts.transitionStatus({
      id: contactId,
      fromStatus: "active",
      toStatus: "archived",
      archivedAt: new Date(),
      isPrimary: false,
      updatedByUserId: actorUserId,
    });
    if (!row) {
      return (await repos.partnerContacts.findById(contactId)) ?? contact;
    }
    await recordPartnerContactArchived(repos, {
      workspaceId: partner.workspaceId,
      actorUserId,
      partnerId: partner.id,
      partnerName: partner.name,
      contactId,
    });
    return row;
  });

  return toPartnerContactParent(updated);
};
