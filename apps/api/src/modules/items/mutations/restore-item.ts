import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { recordItemRestored } from "../activity";
import { requireEditableItemAccess } from "../helpers/access";
import { toItemParent } from "../mapper";

export const restoreItemResolver: NonNullable<
  MutationResolvers["restoreItem"]
> = async (_parent, { itemId }, ctx) => {
  requireAuth(ctx);
  const { item, event } = await requireEditableItemAccess(
    ctx,
    itemId,
    "item.restore",
  );
  if (item.status === "active") {
    throw new ApiError("INVALID_INPUT", "Item is already active");
  }

  const restored = await ctx.db.transaction(async ({ repos }) => {
    await repos.items.lockEventItems(event.id);
    const row = await repos.items.restore({
      id: itemId,
      updatedByUserId: ctx.user.id,
    });
    await recordItemRestored(repos, {
      workspaceId: event.workspaceId,
      eventId: event.id,
      actorUserId: ctx.user.id,
      itemId,
      itemName: row.name,
    });
    return row;
  });

  return toItemParent(restored);
};
