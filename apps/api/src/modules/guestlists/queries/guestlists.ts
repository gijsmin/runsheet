import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventExists } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { toGuestlistRepoFilter } from "../helpers/filters";
import { toGuestlistParent } from "../mapper";

export const guestlistsResolver: NonNullable<
  QueryResolvers["guestlists"]
> = async (_parent, { eventId, filter }, ctx) => {
  requireAuth(ctx);

  const event = await ctx.loaders.eventById.load(eventId);
  assertEventExists(event);

  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "guestlist.view",
  });

  const repoFilter = toGuestlistRepoFilter(filter);
  const useDefaultLoader =
    repoFilter.status === "active" && repoFilter.includeDeleted === false;
  const rows = useDefaultLoader
    ? await ctx.loaders.guestlistsByEventId.load(eventId)
    : await ctx.repos.guestlists.listForEvent({ eventId, filter: repoFilter });
  return rows.map(toGuestlistParent);
};
