import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { loadVisibleGuestlist } from "../helpers/access";
import { toGuestlistParent } from "../mapper";

export const guestlistResolver: NonNullable<
  QueryResolvers["guestlist"]
> = async (_parent, { id }, ctx) => {
  requireAuth(ctx);
  const loaded = await loadVisibleGuestlist(ctx, id);
  if (!loaded) return null;
  const { guestlist } = loaded;
  await requireEventPermission(ctx, {
    workspaceId: guestlist.workspaceId,
    eventId: guestlist.eventId,
    requiredKey: "guestlist.view",
  });
  return toGuestlistParent(guestlist);
};
