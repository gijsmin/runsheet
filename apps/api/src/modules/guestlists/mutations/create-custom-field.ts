import type { MutationResolvers } from "@generated/resolvers";
import type { CustomField, Repositories } from "@runsheet/database";
import { createCustomFieldInputSchema } from "@runsheet/validation";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { recordCustomFieldCreated } from "../activity";
import { assertValidCustomFieldDefinition } from "../custom-fields/helpers/default-value";
import { toCustomFieldParent } from "../custom-fields/mapper";
import {
  assertCustomFieldsFeature,
  requireEditableGuestlistAccess,
} from "../helpers/access";
import { allocateCustomFieldKey } from "../helpers/uniqueness";

export const createCustomFieldResolver: NonNullable<
  MutationResolvers["createCustomField"]
> = async (_parent, { guestlistId, input }, ctx) => {
  requireAuth(ctx);
  const { guestlist } = await requireEditableGuestlistAccess(
    ctx,
    guestlistId,
    "guestlist.custom_fields.manage",
  );
  await assertCustomFieldsFeature(ctx, guestlist.workspaceId);
  const parsed = parseInput(createCustomFieldInputSchema, input);

  const created = await ctx.db.transaction(async ({ repos }) => {
    await repos.customFields.lockGuestlistCustomFields(guestlistId);
    const key = await allocateCustomFieldKey(repos, {
      guestlistId,
      label: parsed.label,
    });
    const options = parsed.options ?? null;
    const defaultValue = assertValidCustomFieldDefinition({
      type: parsed.type,
      options,
      defaultValue: parsed.defaultValue ?? null,
    });
    const row = await insertCustomField(repos, {
      workspaceId: guestlist.workspaceId,
      eventId: guestlist.eventId,
      guestlistId,
      label: parsed.label,
      key,
      type: parsed.type,
      description: parsed.description ?? null,
      required: parsed.required ?? false,
      sticky: parsed.sticky ?? false,
      portalEditable: parsed.portalEditable ?? false,
      options,
      defaultValue,
      sortOrder:
        await repos.customFields.nextSortOrderForGuestlist(guestlistId),
      createdByUserId: ctx.user.id,
      updatedByUserId: ctx.user.id,
    });
    await recordCustomFieldCreated(repos, {
      workspaceId: guestlist.workspaceId,
      eventId: guestlist.eventId,
      actorUserId: ctx.user.id,
      guestlistId,
      customFieldId: row.id,
      customFieldLabel: row.label,
    });
    return row;
  });

  return toCustomFieldParent(created);
};

const insertCustomField = async (
  repos: Repositories,
  input: Parameters<Repositories["customFields"]["create"]>[0],
): Promise<CustomField> => {
  try {
    return await repos.customFields.create(input);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Custom field already exists", {
        cause: err,
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};
