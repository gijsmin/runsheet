import type { MutationResolvers } from "@generated/resolvers";
import type { PartnerContact, Repositories } from "@runsheet/database";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { recordPartnerContactUpdated } from "../../activity";
import { requireContactAccess } from "../../helpers/access";
import {
  assertContactCanBecomePrimary,
  assertPartnerEditable,
} from "../../helpers/assertions";
import { toPartnerContactParent } from "../mapper";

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
    const row = await setPrimary(repos, {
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

const setPrimary = async (
  repos: Repositories,
  args: Parameters<Repositories["partnerContacts"]["setPrimary"]>[0],
): Promise<PartnerContact> => {
  try {
    return await repos.partnerContacts.setPrimary(args);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Partner already has a primary contact", {
        cause: err,
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};
