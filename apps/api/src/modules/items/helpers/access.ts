import type { Event, Item } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import type { GraphQLContext } from "@/core/graphql/context";
import { assertEventEditable } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";

export type LoadedItem = {
  item: Item;
  event: Event;
};

/** Loads an item with its visible event after verifying ownership alignment. */
export const loadVisibleItem = async (
  ctx: GraphQLContext,
  itemId: string,
): Promise<LoadedItem | null> => {
  const item = await ctx.repos.items.findById(itemId);
  if (!item || item.deletedAt !== null) return null;

  const event = ctx.loaders
    ? await ctx.loaders.eventById.load(item.eventId)
    : await ctx.repos.events.findById(item.eventId);
  if (!event || event.deletedAt !== null) return null;

  assertItemEventOwnership(item, event);
  return { item, event };
};

/** Requires event permission and editable event state for an item. */
export const requireEditableItemAccess = async (
  ctx: GraphQLContext,
  itemId: string,
  requiredKey: string,
): Promise<LoadedItem> => {
  const loaded = await requireItemAccess(ctx, itemId, requiredKey);
  assertEventEditable(loaded.event);
  return loaded;
};

const requireItemAccess = async (
  ctx: GraphQLContext,
  itemId: string,
  requiredKey: string,
): Promise<LoadedItem> => {
  const loaded = await loadVisibleItem(ctx, itemId);
  assertFound(loaded, "Item not found");
  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey,
  });
  return loaded;
};

const assertItemEventOwnership = (item: Item, event: Event): void => {
  if (item.eventId !== event.id || item.workspaceId !== event.workspaceId) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Item ownership mismatch");
  }
};
