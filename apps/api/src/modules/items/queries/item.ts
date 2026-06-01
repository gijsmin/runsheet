import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadVisibleItem } from "../helpers/access";
import { toItemParent } from "../mapper";

export const itemResolver: NonNullable<QueryResolvers["item"]> = async (
  _parent,
  { id },
  ctx,
) => {
  requireAuth(ctx);
  const loaded = await loadVisibleItem(ctx, id);
  if (!loaded) return null;

  await requireEventPermission(ctx, {
    workspaceId: loaded.event.workspaceId,
    eventId: loaded.event.id,
    requiredKey: "item.view",
  });

  return toItemParent(loaded.item);
};
