import type { MutationResolvers } from "@generated/resolvers";
import { reorderItemsInputSchema } from "@runsheet/validation";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertEventEditable,
  assertEventExists,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { recordItemsReordered } from "../activity";
import {
  assertExactItemReorderSet,
  orderedItemIdsUnchanged,
} from "../helpers/reorder";
import { toItemParent } from "../mapper";

export const reorderItemsResolver: NonNullable<
  MutationResolvers["reorderItems"]
> = async (_parent, { eventId, input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(reorderItemsInputSchema, input);
  const event = await ctx.repos.events.findById(eventId);
  assertEventExists(event);
  const access = await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "item.reorder",
  });
  assertEventEditable(event);

  const rows = await ctx.db.transaction(async ({ repos }) => {
    await repos.items.lockEventItems(eventId);
    const current = await repos.items.listActiveSiblingsForReorder(eventId);
    const currentIds = current.map((row) => row.id);
    assertExactItemReorderSet(parsed.itemIds, currentIds);
    if (orderedItemIdsUnchanged(parsed.itemIds, currentIds)) return current;
    const reordered = await repos.items.reorder({
      eventId,
      orderedIds: parsed.itemIds,
      updatedByUserId: access.membership.userId,
    });
    await recordItemsReordered(repos, {
      workspaceId: event.workspaceId,
      eventId,
      actorUserId: access.membership.userId,
      orderedIds: parsed.itemIds,
    });
    return reordered;
  });

  return rows.map(toItemParent);
};
