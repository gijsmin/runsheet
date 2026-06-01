import type { MutationResolvers } from "@generated/resolvers";
import type { PartnerContact, Repositories } from "@runsheet/database";
import { createPartnerContactInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { recordPartnerContactCreated } from "../../activity";
import { requirePartnerAccess } from "../../helpers/access";
import { assertPartnerEditable } from "../../helpers/assertions";
import { toPartnerContactParent } from "../mapper";

/** `createPartnerContact(partnerId, input)`: workspace-scoped create; clears the previous primary first when created as primary. */
export const createPartnerContactResolver: NonNullable<
  MutationResolvers["createPartnerContact"]
> = async (_parent, { partnerId, input }, ctx) => {
  const { partner, access } = await requirePartnerAccess(
    ctx,
    partnerId,
    "partner.contacts.create",
  );
  assertPartnerEditable(partner);
  const parsed = parseInput(createPartnerContactInputSchema, input);
  const actorUserId = access.membership.userId;
  const isPrimary = parsed.isPrimary ?? false;

  const created = await ctx.db.transaction(async ({ repos }) => {
    // Clear the previous primary before insert so the partial unique index
    // (one active primary per partner) never trips.
    if (isPrimary) {
      await repos.partnerContacts.clearPrimaryForPartner({
        partnerId,
        updatedByUserId: actorUserId,
      });
    }
    const row = await insertContact(repos, {
      partnerId,
      firstName: parsed.firstName,
      lastName: parsed.lastName ?? null,
      email: parsed.email ?? null,
      phone: parsed.phone ?? null,
      role: parsed.role ?? null,
      notes: parsed.notes ?? null,
      isPrimary,
      createdByUserId: actorUserId,
      updatedByUserId: actorUserId,
    });
    await recordPartnerContactCreated(repos, {
      workspaceId: partner.workspaceId,
      actorUserId,
      partnerId,
      partnerName: partner.name,
      contactId: row.id,
    });
    return row;
  });

  return toPartnerContactParent(created);
};

const insertContact = async (
  repos: Repositories,
  input: Parameters<Repositories["partnerContacts"]["create"]>[0],
): Promise<PartnerContact> => {
  try {
    return await repos.partnerContacts.create(input);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Partner already has a primary contact", {
        cause: err,
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};
