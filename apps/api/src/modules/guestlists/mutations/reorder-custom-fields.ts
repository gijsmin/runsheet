import type { MutationResolvers } from "@generated/resolvers";
import { reorderCustomFieldsInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { assertExactReorderSet, orderedIdsUnchanged } from "@/core/reorder";
import { recordCustomFieldsReordered } from "../activity";
import { toCustomFieldParent } from "../custom-fields/mapper";
import {
  assertCustomFieldsFeature,
  requireEditableGuestlistAccess,
} from "../helpers/access";

export const reorderCustomFieldsResolver: NonNullable<
  MutationResolvers["reorderCustomFields"]
> = async (_parent, { guestlistId, input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(reorderCustomFieldsInputSchema, input);
  const { guestlist } = await requireEditableGuestlistAccess(
    ctx,
    guestlistId,
    "guestlist.custom_fields.manage",
  );
  await assertCustomFieldsFeature(ctx, guestlist.workspaceId);

  const rows = await ctx.db.transaction(async ({ repos }) => {
    await repos.customFields.lockGuestlistCustomFields(guestlistId);
    const current =
      await repos.customFields.listActiveSiblingsForReorder(guestlistId);
    const currentIds = current.map((row) => row.id);
    assertExactReorderSet(parsed.customFieldIds, currentIds, "customFieldIds");
    if (orderedIdsUnchanged(parsed.customFieldIds, currentIds)) {
      return current;
    }
    const reordered = await repos.customFields.reorder({
      guestlistId,
      orderedIds: parsed.customFieldIds,
      updatedBy: ctx.user.id,
    });
    await recordCustomFieldsReordered(repos, {
      workspaceId: guestlist.workspaceId,
      eventId: guestlist.eventId,
      actorUserId: ctx.user.id,
      guestlistId,
      orderedIds: parsed.customFieldIds,
    });
    return reordered;
  });

  return rows.map(toCustomFieldParent);
};
