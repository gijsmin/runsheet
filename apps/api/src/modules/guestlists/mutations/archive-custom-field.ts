import type { MutationResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { recordCustomFieldArchived } from "../activity";
import { toCustomFieldParent } from "../custom-fields/mapper";
import {
  assertCustomFieldsFeature,
  requireEditableCustomFieldAccess,
} from "../helpers/access";

export const archiveCustomFieldResolver: NonNullable<
  MutationResolvers["archiveCustomField"]
> = async (_parent, { customFieldId }, ctx) => {
  requireAuth(ctx);
  const { customField } = await requireEditableCustomFieldAccess(
    ctx,
    customFieldId,
  );
  await assertCustomFieldsFeature(ctx, customField.workspaceId);
  if (customField.status === "archived") {
    return toCustomFieldParent(customField);
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.customFields.setStatus({
      id: customFieldId,
      status: "archived",
      archivedAt: new Date(),
      updatedByUserId: ctx.user.id,
    });
    await recordCustomFieldArchived(repos, {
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
