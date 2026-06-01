import type { MutationResolvers } from "@generated/resolvers";
import type { CustomField, Repositories } from "@runsheet/database";
import { updateCustomFieldInputSchema } from "@runsheet/validation";
import { diffFields } from "@/core/activity/changes";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { recordCustomFieldUpdated } from "../activity";
import { assertValidCustomFieldDefinition } from "../custom-fields/helpers/default-value";
import { toCustomFieldParent } from "../custom-fields/mapper";
import {
  assertCustomFieldsFeature,
  requireEditableCustomFieldAccess,
} from "../helpers/access";

type CustomFieldUpdatePatch = Parameters<
  Repositories["customFields"]["update"]
>[1];

export const updateCustomFieldResolver: NonNullable<
  MutationResolvers["updateCustomField"]
> = async (_parent, { customFieldId, input }, ctx) => {
  requireAuth(ctx);
  const { customField } = await requireEditableCustomFieldAccess(
    ctx,
    customFieldId,
  );
  await assertCustomFieldsFeature(ctx, customField.workspaceId);
  const parsed = parseInput(updateCustomFieldInputSchema, input);

  const options =
    parsed.options !== undefined
      ? parsed.options
      : (customField.options ?? null);
  const defaultValueInput =
    parsed.defaultValue !== undefined
      ? parsed.defaultValue
      : (customField.defaultValue ?? null);
  const defaultValue = assertValidCustomFieldDefinition({
    type: customField.type,
    options,
    defaultValue: defaultValueInput,
  });

  const patch: CustomFieldUpdatePatch = {};
  if (parsed.label !== undefined) patch.label = parsed.label;
  if (parsed.description !== undefined) patch.description = parsed.description;
  if (parsed.required !== undefined) patch.required = parsed.required;
  if (parsed.sticky !== undefined) patch.sticky = parsed.sticky;
  if (parsed.portalEditable !== undefined) {
    patch.portalEditable = parsed.portalEditable;
  }
  if (parsed.options !== undefined) patch.options = options;
  if (parsed.defaultValue !== undefined) patch.defaultValue = defaultValue;
  patch.updatedByUserId = ctx.user.id;

  const changes = diffFields(customField, patch);
  if (Object.keys(changes).length === 0) {
    return toCustomFieldParent(customField);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await updateCustomField(repos, customFieldId, patch);
    await recordCustomFieldUpdated(repos, {
      workspaceId: customField.workspaceId,
      eventId: customField.eventId,
      actorUserId: ctx.user.id,
      guestlistId: customField.guestlistId,
      customFieldId,
      customFieldLabel: row.label,
      changes,
    });
    return row;
  });

  return toCustomFieldParent(updated);
};

const updateCustomField = async (
  repos: Repositories,
  id: string,
  patch: CustomFieldUpdatePatch,
): Promise<CustomField> => {
  try {
    return await repos.customFields.update(id, patch);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError("CONFLICT", "Custom field already exists", {
        cause: err,
      });
    }
    throw mapPostgresError(err) ?? err;
  }
};
