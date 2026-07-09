import type { OrderRow } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import {
  assertEventEditable,
  assertEventExists,
  type ExistingEvent,
} from "@/modules/events/helpers/assertions";
import { requireEventPermission } from "@/modules/events/helpers/permissions";

export type ResolvedOrder = {
  order: OrderRow;
  event: ExistingEvent;
  actorUserId: string;
};

/**
 * Loads an order, asserts the ownership chain (order → event → workspace),
 * and enforces the event permission. Soft-deleted orders read as missing.
 */
export const requireOrder = async (
  ctx: GraphQLContext,
  args: { orderId: string; requiredKey: string },
): Promise<ResolvedOrder> => {
  requireAuth(ctx);
  const order = await ctx.repos.orders.findById(args.orderId);
  if (!order || order.deletedAt !== null) {
    throw new ApiError("NOT_FOUND", "Order not found");
  }
  const event = await ctx.loaders.eventById.load(order.eventId);
  assertEventExists(event);
  if (event.workspaceId !== order.workspaceId) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Order ownership mismatch");
  }
  const access = await requireEventPermission(ctx, {
    workspaceId: order.workspaceId,
    eventId: order.eventId,
    requiredKey: args.requiredKey,
  });
  return { order, event, actorUserId: access.membership.userId };
};

/** {@link requireOrder} plus the archived-event write gate. */
export const requireOrderForMutation = async (
  ctx: GraphQLContext,
  args: { orderId: string; requiredKey: string },
): Promise<ResolvedOrder> => {
  const resolved = await requireOrder(ctx, args);
  assertEventEditable(resolved.event);
  return resolved;
};
