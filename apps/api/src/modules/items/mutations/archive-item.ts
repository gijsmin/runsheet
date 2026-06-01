import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { recordItemArchived } from "../activity";
import { requireEditableItemAccess } from "../helpers/access";
import { toItemParent } from "../mapper";

export const archiveItemResolver: NonNullable<
  MutationResolvers["archiveItem"]
> = async (_parent, { itemId }, ctx) => {
  requireAuth(ctx);
  const { item, event } = await requireEditableItemAccess(
    ctx,
    itemId,
    "item.archive",
  );
  if (item.status === "archived") {
    throw new ApiError("INVALID_INPUT", "Item is already archived");
  }

  const archived = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.items.archive({
      id: itemId,
      archivedAt: new Date(),
      updatedByUserId: ctx.user.id,
    });
    await recordItemArchived(repos, {
      workspaceId: event.workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      itemId,
      itemName: row.name,
    });
    return row;
  });

  return toItemParent(archived);
};
