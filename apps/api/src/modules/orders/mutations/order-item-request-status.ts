import type { MutationResolvers } from "@generated/resolvers";
import { applyOrderItemRequestsStatus } from "../helpers/item-request-status";

/**
 * The four order review queue actions (spec 0032 D12): thin wrappers over the
 * shared transition machinery, gated by `item.approve` like every other
 * assigned-item review action. Restore re-enters review as `pending` (never
 * directly back to approved).
 */

export const approveOrderItemRequestsResolver: NonNullable<
  MutationResolvers["approveOrderItemRequests"]
> = (_parent, { orderId, assignedItemIds }, ctx) =>
  applyOrderItemRequestsStatus(ctx, {
    orderId,
    assignedItemIds,
    status: "approved",
  });

export const declineOrderItemRequestsResolver: NonNullable<
  MutationResolvers["declineOrderItemRequests"]
> = (_parent, { orderId, assignedItemIds, reviewNote }, ctx) =>
  applyOrderItemRequestsStatus(ctx, {
    orderId,
    assignedItemIds,
    status: "declined",
    ...(reviewNote !== undefined ? { reviewNote } : {}),
  });

export const revokeOrderItemRequestsResolver: NonNullable<
  MutationResolvers["revokeOrderItemRequests"]
> = (_parent, { orderId, assignedItemIds }, ctx) =>
  applyOrderItemRequestsStatus(ctx, {
    orderId,
    assignedItemIds,
    status: "revoked",
  });

export const restoreOrderItemRequestsResolver: NonNullable<
  MutationResolvers["restoreOrderItemRequests"]
> = (_parent, { orderId, assignedItemIds }, ctx) =>
  applyOrderItemRequestsStatus(ctx, {
    orderId,
    assignedItemIds,
    status: "pending",
  });
