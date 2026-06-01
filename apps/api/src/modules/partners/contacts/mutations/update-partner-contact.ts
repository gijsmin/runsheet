import type { MutationResolvers } from "@generated/resolvers";
import type { PartnerContact, Repositories } from "@runsheet/database";
import { updatePartnerContactInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { recordPartnerContactUpdated } from "../../activity";
import { requireContactAccess } from "../../helpers/access";
import {
  assertContactCanBecomePrimary,
  assertPartnerEditable,
} from "../../helpers/assertions";
import { toPartnerContactParent } from "../mapper";

type ContactUpdatePatch = Parameters<
  Repositories["partnerContacts"]["update"]
>[1];

// camelCase free-text/PII fields recorded only as `{ changed: true }`.
const FREE_TEXT_FIELDS = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "role",
  "notes",
] as const;

type BoundedDelta<T> = { from: T; to: T };

/** `updatePartnerContact(contactId, input)`: patch-style update with single-primary handling, rejected on archived partners. */
export const updatePartnerContactResolver: NonNullable<
  MutationResolvers["updatePartnerContact"]
> = async (_parent, { contactId, input }, ctx) => {
  const { contact, partner, access } = await requireContactAccess(
    ctx,
    contactId,
    "partner.contacts.update",
  );
  assertPartnerEditable(partner);
  const parsed = parseInput(updatePartnerContactInputSchema, input);
  const actorUserId = access.membership.userId;
  const partnerId = partner.id;

  const patch: ContactUpdatePatch = {};
  if (parsed.firstName !== undefined) patch.firstName = parsed.firstName;
  if (parsed.lastName !== undefined) patch.lastName = parsed.lastName ?? null;
  if (parsed.email !== undefined) patch.email = parsed.email ?? null;
  if (parsed.phone !== undefined) patch.phone = parsed.phone ?? null;
  if (parsed.role !== undefined) patch.role = parsed.role ?? null;
  if (parsed.notes !== undefined) patch.notes = parsed.notes ?? null;

  const changedFields = FREE_TEXT_FIELDS.filter(
    (field) =>
      parsed[field] !== undefined && (parsed[field] ?? null) !== contact[field],
  );
  const hasTextChange = changedFields.length > 0;

  // is_primary transitions: true -> become the sole primary; false -> demote
  // only if currently primary. Both happen inside the same transaction as the
  // text update so the partial unique index never sees two active primaries.
  let primaryChange: BoundedDelta<boolean> | undefined;
  if (parsed.isPrimary === true && !contact.isPrimary) {
    assertContactCanBecomePrimary(contact);
    primaryChange = { from: false, to: true };
  } else if (parsed.isPrimary === false && contact.isPrimary) {
    primaryChange = { from: true, to: false };
  }

  if (!hasTextChange && !primaryChange) {
    return toPartnerContactParent(contact);
  }
  if (hasTextChange) patch.updatedByUserId = actorUserId;

  const updated = await ctx.db.transaction(async ({ repos }) => {
    let row = contact;
    if (primaryChange?.to === true) {
      await repos.partnerContacts.clearPrimaryForPartner({
        partnerId,
        updatedByUserId: actorUserId,
      });
      row = await setPrimary(repos, {
        id: contactId,
        updatedByUserId: actorUserId,
      });
    } else if (primaryChange?.to === false) {
      row = await repos.partnerContacts.setPrimaryValue({
        id: contactId,
        isPrimary: false,
        updatedByUserId: actorUserId,
      });
    }
    if (hasTextChange) {
      row = await updateContact(repos, contactId, patch);
    }
    await recordPartnerContactUpdated(repos, {
      workspaceId: partner.workspaceId,
      actorUserId,
      partnerId,
      partnerName: partner.name,
      contactId,
      ...(primaryChange ? { primaryChange } : {}),
      ...(changedFields.length > 0 ? { changedFields } : {}),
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

const updateContact = async (
  repos: Repositories,
  id: string,
  patch: ContactUpdatePatch,
): Promise<PartnerContact> => {
  try {
    return await repos.partnerContacts.update(id, patch);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Partner already has a primary contact", {
        cause: err,
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};
