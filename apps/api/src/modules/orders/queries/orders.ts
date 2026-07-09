import type { QueryResolvers } from "@generated/resolvers";
import type { ListOrdersFilter } from "@runsheet/database";
import { requireAuth } from "@/core/graphql/guards";
import { assertEventExists } from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { fromGqlOrderStatus } from "../helpers/graphql-enums";
import { toOrderParent } from "../mapper";

export const ordersResolver: NonNullable<QueryResolvers["orders"]> = async (
  _parent,
  { eventId, filter },
  ctx,
) => {
  requireAuth(ctx);
  const event = await ctx.loaders.eventById.load(eventId);
  assertEventExists(event);
  await requireEventPermission(ctx, {
    workspaceId: event.workspaceId,
    eventId,
    requiredKey: "order.view",
  });

  const repoFilter: ListOrdersFilter = {};
  if (filter?.status) repoFilter.status = fromGqlOrderStatus(filter.status);
  if (filter?.partnerId) repoFilter.partnerId = filter.partnerId;

  const rows = await ctx.repos.orders.listForEvent({
    eventId,
    filter: repoFilter,
  });
  return rows.map(toOrderParent);
};
