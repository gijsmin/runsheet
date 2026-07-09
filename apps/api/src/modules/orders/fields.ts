import type {
  ItemRequestScope as GqlItemRequestScope,
  OrderItemAllocationResolvers,
  OrderItemRequestResolvers,
  OrderResolvers,
} from "@generated/resolvers";
import type { OrderItemAllocation } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import {
  type AssignedItemParent,
  toAssignedItemParent,
  toAttendeeParent,
} from "@/modules/attendees/mapper";
import { loadEventParent } from "@/modules/events/helpers/event-parent";
import { toGraphQLEventDate } from "@/modules/events/dates/mapper";
import { requireEventPermission } from "@/modules/events/helpers/permissions";
import { toGuestlistParent } from "@/modules/guestlists/mapper";
import { toItemParent } from "@/modules/items/mapper";
import { toPartnerParent } from "@/modules/partners/mapper";
import { toTemplateParent } from "@/modules/templates/mapper";
import {
  allocationCellKey,
  type AllocationUsage,
  buildAllocationUsage,
  getOrderChildCounts,
} from "./helpers/allocation";
import {
  fromGqlItemRequestScope,
  toGqlItemRequestScope,
} from "./helpers/graphql-enums";
import { deriveOrderBadges } from "./helpers/lifecycle";
import type { OrderParent } from "./mapper";
import { toOrderContactParent } from "./mapper";

export type OrderItemAllocationParent = {
  id: string;
  workspaceId: string;
  eventId: string;
  itemId: string;
  eventDateId: string | null;
  scope: GqlItemRequestScope;
  limit: number;
  counters: {
    requested: number;
    pending: number;
    approved: number;
    remaining: number;
  };
};

export type OrderItemRequestParent = {
  assignedItem: AssignedItemParent;
  attendeeId: string | null;
  scope: GqlItemRequestScope;
};

const requireOrderView = async (
  ctx: GraphQLContext,
  parent: OrderParent,
  requiredKey: string,
): Promise<void> => {
  await requireEventPermission(ctx, {
    workspaceId: parent.workspaceId,
    eventId: parent.eventId,
    requiredKey,
  });
};

const toAllocationParent = (
  row: OrderItemAllocation,
  usage: Map<string, AllocationUsage>,
): OrderItemAllocationParent => {
  const cellUsage = usage.get(allocationCellKey(row)) ?? {
    pending: 0,
    approved: 0,
    requested: 0,
  };
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    eventId: row.eventId,
    itemId: row.itemId,
    eventDateId: row.eventDateId,
    scope: toGqlItemRequestScope(row.scope),
    limit: row.limit,
    counters: {
      requested: cellUsage.requested,
      pending: cellUsage.pending,
      approved: cellUsage.approved,
      remaining: Math.max(row.limit - cellUsage.requested, 0),
    },
  };
};

export const orderFieldResolvers: OrderResolvers = {
  event: (parent, _args, ctx) => loadEventParent(ctx, parent.eventId),
  partner: async (parent, _args, ctx) => {
    const partner = await ctx.loaders.partnerById.load(parent.partnerId);
    if (!partner || partner.workspaceId !== parent.workspaceId) {
      throw new ApiError("INTERNAL_SERVER_ERROR", "Partner ownership mismatch");
    }
    return toPartnerParent(partner);
  },
  portalTemplate: async (parent, _args, ctx) => {
    if (!parent.portalTemplateId) return null;
    const template = await ctx.loaders.templateById.load(
      parent.portalTemplateId,
    );
    if (!template || template.eventId !== parent.eventId) return null;
    return toTemplateParent(template);
  },
  contacts: async (parent, _args, ctx) => {
    const rows = await ctx.loaders.orderContactsByOrderId.load(parent.id);
    return rows.map(toOrderContactParent);
  },
  guestlistAccess: async (parent, _args, ctx) => {
    const rows = await ctx.loaders.orderGuestlistAccessByOrderId.load(
      parent.id,
    );
    const guestlists = await Promise.all(
      rows.map((row) => ctx.loaders.guestlistById.load(row.guestlistId)),
    );
    return guestlists
      .filter(
        (guestlist): guestlist is NonNullable<typeof guestlist> =>
          guestlist !== null && guestlist.deletedAt === null,
      )
      .map(toGuestlistParent);
  },
  itemAllocations: async (parent, _args, ctx) => {
    const [rows, cells] = await Promise.all([
      ctx.loaders.orderItemAllocationsByOrderId.load(parent.id),
      ctx.repos.assignedItems.countCellsByOrderId(parent.id),
    ]);
    const usage = buildAllocationUsage(cells);
    return rows.map((row) => toAllocationParent(row, usage));
  },
  attendees: async (parent, _args, ctx) => {
    await requireOrderView(ctx, parent, "attendee.view");
    const rows = await ctx.repos.attendees.listByOrderId(parent.id);
    return rows.map(toAttendeeParent);
  },
  itemRequests: async (parent, args, ctx) => {
    await requireOrderView(ctx, parent, "item.view");
    const rows = await ctx.repos.assignedItems.listByOrderId({
      orderId: parent.id,
      scope: fromGqlItemRequestScope(args.scope),
    });
    return rows.map(
      (row): OrderItemRequestParent => ({
        assignedItem: toAssignedItemParent(row),
        attendeeId: row.attendeeId,
        scope: toGqlItemRequestScope(row.scope),
      }),
    );
  },
  pendingCounts: async (parent, _args, ctx) => {
    const counts = await getOrderChildCounts(ctx.repos, parent.id);
    return {
      pendingAttendees: counts.pendingAttendees,
      pendingAttendeeItems: counts.pendingAttendeeItems,
      pendingOrderItems: counts.pendingOrderItems,
      total:
        counts.pendingAttendees +
        counts.pendingAttendeeItems +
        counts.pendingOrderItems,
    };
  },
  badges: async (parent, _args, ctx) => {
    const counts = await getOrderChildCounts(ctx.repos, parent.id);
    return deriveOrderBadges(
      {
        status: parent.storedStatus,
        portalActive: parent.portalActive,
        deadlineAt: parent.deadlineAt,
        allowEditsAfterSubmit: parent.allowEditsAfterSubmit,
        portalLastOpenedAt: parent.portalLastOpenedAt,
      },
      counts,
    );
  },
};

export const orderItemAllocationFieldResolvers: OrderItemAllocationResolvers = {
  item: async (parent, _args, ctx) => {
    const item = await ctx.loaders.itemById.load(parent.itemId);
    if (!item || item.eventId !== parent.eventId) {
      throw new ApiError("INTERNAL_SERVER_ERROR", "Item ownership mismatch");
    }
    return toItemParent(item);
  },
  eventDate: async (parent, _args, ctx) => {
    if (!parent.eventDateId) return null;
    const date = await ctx.loaders.eventDateById.load(parent.eventDateId);
    return date ? toGraphQLEventDate(date) : null;
  },
};

export const orderItemRequestFieldResolvers: OrderItemRequestResolvers = {
  attendee: async (parent, _args, ctx) => {
    if (!parent.attendeeId) return null;
    const attendee = await ctx.loaders.attendeeById.load(parent.attendeeId);
    return attendee ? toAttendeeParent(attendee) : null;
  },
};
