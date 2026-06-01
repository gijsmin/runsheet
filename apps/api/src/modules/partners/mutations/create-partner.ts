import type { MutationResolvers } from "@generated/resolvers";
import type { Partner, Repositories } from "@runsheet/database";
import { createPartnerInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { recordPartnerCreated } from "../activity";
import { toPartnerParent } from "../mapper";

/** `createPartner(workspaceId, input)`: workspace-scoped create with case-folded uniqueness. */
export const createPartnerResolver: NonNullable<
  MutationResolvers["createPartner"]
> = async (_parent, { workspaceId, input }, ctx) => {
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "partner.create",
  );
  const parsed = parseInput(createPartnerInputSchema, input);

  const created = await ctx.db.transaction(async ({ repos }) => {
    const row = await insertPartner(repos, {
      workspaceId,
      name: parsed.name,
      type: parsed.type,
      website: parsed.website ?? null,
      emailDomain: parsed.emailDomain ?? null,
      phone: parsed.phone ?? null,
      notes: parsed.notes ?? null,
      createdByUserId: access.membership.userId,
      updatedByUserId: access.membership.userId,
    });
    await recordPartnerCreated(repos, {
      workspaceId,
      actorUserId: access.membership.userId,
      partnerId: row.id,
      partnerName: row.name,
    });
    return row;
  });

  return toPartnerParent(created);
};

const insertPartner = async (
  repos: Repositories,
  input: Parameters<Repositories["partners"]["create"]>[0],
): Promise<Partner> => {
  try {
    return await repos.partners.create(input);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Partner already exists", { cause: err });
    }
    throw mapPostgresError(err) ?? err;
  }
};
