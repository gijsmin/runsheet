import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toGraphQLEventDate } from "../dates/mapper";
import { assertEventExists } from "../helpers/assertions";
import { requireEventPermission } from "../helpers/permissions";

/** Lists event dates for a visible event ordered by `(startsAt, name)`. */
export const eventDatesResolver: NonNullable<
  QueryResolvers["eventDates"]
> = async (_parent, { eventId }, ctx) => {
  requireAuth(ctx);

  const event = await ctx.loaders.eventById.load(eventId);
  assertEventExists(event);

  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "event.view",
  });

  const rows = await ctx.repos.eventDates.listForEvent(eventId);
  return rows.map(toGraphQLEventDate);
};
