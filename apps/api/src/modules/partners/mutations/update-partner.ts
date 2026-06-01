import type { MutationResolvers } from "@generated/resolvers";
import type { Partner, PartnerType, Repositories } from "@runsheet/database";
import { updatePartnerInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { recordPartnerUpdated } from "../activity";
import { requirePartnerAccess } from "../helpers/access";
import { assertPartnerEditable } from "../helpers/assertions";
import { toPartnerParent } from "../mapper";

type PartnerUpdatePatch = Parameters<Repositories["partners"]["update"]>[1];

// camelCase free-text/scalar fields whose change is recorded as `{ changed: true }`.
const FREE_TEXT_FIELDS = [
  "name",
  "website",
  "emailDomain",
  "phone",
  "notes",
] as const;

/** `updatePartner(partnerId, input)`: patch-style update, rejected on archived partners. */
export const updatePartnerResolver: NonNullable<
  MutationResolvers["updatePartner"]
> = async (_parent, { partnerId, input }, ctx) => {
  requireAuth(ctx);
  const { partner } = await requirePartnerAccess(
    ctx,
    partnerId,
    "partner.update",
  );
  assertPartnerEditable(partner);
  const parsed = parseInput(updatePartnerInputSchema, input);

  const patch: PartnerUpdatePatch = {};
  if (parsed.name !== undefined) patch.name = parsed.name;
  if (parsed.type !== undefined) patch.type = parsed.type;
  if (parsed.website !== undefined) patch.website = parsed.website;
  if (parsed.emailDomain !== undefined) patch.emailDomain = parsed.emailDomain;
  if (parsed.phone !== undefined) patch.phone = parsed.phone;
  if (parsed.notes !== undefined) patch.notes = parsed.notes;
  patch.updatedByUserId = ctx.user.id;

  const typeChange =
    parsed.type !== undefined && parsed.type !== partner.type
      ? ({ from: partner.type, to: parsed.type } satisfies {
          from: PartnerType;
          to: PartnerType;
        })
      : undefined;
  const changedFields = FREE_TEXT_FIELDS.filter(
    (field) => parsed[field] !== undefined && parsed[field] !== partner[field],
  );

  if (!typeChange && changedFields.length === 0) {
    return toPartnerParent(partner);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await updatePartner(repos, partnerId, patch);
    await recordPartnerUpdated(repos, {
      workspaceId: partner.workspaceId,
      actorUserId: ctx.user.id,
      partnerId,
      partnerName: row.name,
      ...(typeChange ? { typeChange } : {}),
      ...(changedFields.length > 0 ? { changedFields } : {}),
    });
    return row;
  });

  return toPartnerParent(updated);
};

const updatePartner = async (
  repos: Repositories,
  id: string,
  patch: PartnerUpdatePatch,
): Promise<Partner> => {
  try {
    return await repos.partners.update(id, patch);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Partner already exists", { cause: err });
    }
    throw mapPostgresError(err) ?? err;
  }
};
