import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { recordCustomFieldRestored } from "../activity";
import { toCustomFieldParent } from "../custom-fields/mapper";
import {
  assertCustomFieldsFeature,
  requireEditableCustomFieldAccess,
} from "../helpers/access";

export const restoreCustomFieldResolver: NonNullable<
  MutationResolvers["restoreCustomField"]
> = async (_parent, { customFieldId }, ctx) => {
  requireAuth(ctx);
  const { customField } = await requireEditableCustomFieldAccess(
    ctx,
    customFieldId,
  );
  await assertCustomFieldsFeature(ctx, customField.workspaceId);
  if (customField.status === "active") {
    return toCustomFieldParent(customField);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.customFields.setStatus({
      id: customFieldId,
      status: "active",
      archivedAt: null,
      updatedByUserId: ctx.user.id,
    });
    await recordCustomFieldRestored(repos, {
      workspaceId: customField.workspaceId,
      eventId: customField.eventId,
      actorUserId: ctx.user.id,
      guestlistId: customField.guestlistId,
      customFieldId,
      customFieldLabel: row.label,
    });
    return row;
  });

  return toCustomFieldParent(updated);
};
