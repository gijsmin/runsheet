import type { AssignedItem, AssignedItemStatus } from "@runsheet/database";
import { formatOrderDisplayCode } from "@runsheet/validation";
import { recordUserActivity } from "@/core/activity/record";
import type { ActivityType } from "@/core/activity/types";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { isAllowedAssignedItemTransition } from "@/modules/attendees/helpers/assigned-item-transitions";
import { allocationCellKey, buildAllocationUsage } from "./allocation";
import { requireOrderForMutation } from "./references";
import { type OrderParent, toOrderParent } from "../mapper";

const ACTIVITY_BY_TARGET: Record<
  Extract<AssignedItemStatus, "approved" | "declined" | "revoked" | "pending">,
  ActivityType
> = {
  approved: "assigned_item.approved",
  declined: "assigned_item.declined",
  revoked: "assigned_item.revoked",
  pending: "assigned_item.restored",
};

/**
 * Order-scoped review entry point over the shipped assigned-item machinery
 * (spec 0032 D12): applies one status transition to a batch of the order's
 * request rows — both scopes — through the same strict transition table.
 * Order-scoped rows have no attendee, so no attendee-date rules apply; issue
 * actions never route here (order-scoped rows are not issuable in MVP).
 * Usage-increasing transitions (reactivation to pending/approved) are checked
 * against the order's allocations under the per-order advisory lock shared
 * with the 0033 write paths.
 */
export const applyOrderItemRequestsStatus = async (
  ctx: GraphQLContext,
  args: {
    orderId: string;
    assignedItemIds: readonly string[];
    status: Extract<
      AssignedItemStatus,
      "approved" | "declined" | "revoked" | "pending"
    >;
    reviewNote?: string | null;
  },
): Promise<OrderParent> => {
  const { order, actorUserId } = await requireOrderForMutation(ctx, {
    orderId: args.orderId,
    requiredKey: "item.approve",
  });
  // Blank notes clear rather than store empty strings.
  const reviewNote =
    args.reviewNote === undefined ? undefined : args.reviewNote?.trim() || null;

  const ids = [...new Set(args.assignedItemIds)];
  if (ids.length === 0) {
    throw new ApiError("INVALID_INPUT", "No item requests provided");
  }
  const loaded = await Promise.all(
    ids.map((id) => ctx.repos.assignedItems.findById(id)),
  );
  const rows: AssignedItem[] = [];
  for (const row of loaded) {
    if (!row || row.deletedAt !== null || row.orderId !== order.id) {
      throw new ApiError("NOT_FOUND", "Item request not found on this order");
    }
    rows.push(row);
  }

  const target = args.status;
  const toUpdate: AssignedItem[] = [];
  for (const row of rows) {
    if (row.status === target) continue; // idempotent no-op
    if (!isAllowedAssignedItemTransition(row.status, target)) {
      throw new ApiError(
        "ASSIGNED_ITEM_INVALID_TRANSITION",
        `Cannot change an item request from ${row.status} to ${target}`,
      );
    }
    if (target === "revoked" && row.issuedAt !== null) {
      throw new ApiError(
        "ASSIGNED_ITEM_INVALID_TRANSITION",
        "Cannot revoke an issued assigned item; undo the issue first",
      );
    }
    toUpdate.push(row);
  }
  if (toUpdate.length === 0) return toOrderParent(order);

  // Reactivations (declined/revoked → pending/approved) consume allocation
  // capacity again; count them per cell for the in-lock check below.
  const usageIncreasing =
    target === "pending" || target === "approved"
      ? toUpdate.filter(
          (row) => row.status === "declined" || row.status === "revoked",
        )
      : [];

  const updated = await ctx.db.transaction(async ({ repos }) => {
    if (usageIncreasing.length > 0) {
      await repos.orders.lockOrderAllocations(order.id);
      const [allocations, cells] = await Promise.all([
        repos.orderItemAllocations.listForOrder(order.id),
        repos.assignedItems.countCellsByOrderId(order.id),
      ]);
      const usage = buildAllocationUsage(cells);
      const increases = new Map<string, number>();
      for (const row of usageIncreasing) {
        const key = allocationCellKey(row);
        increases.set(key, (increases.get(key) ?? 0) + 1);
      }
      const allocationsByKey = new Map(
        allocations.map((slot) => [allocationCellKey(slot), slot]),
      );
      for (const [key, increase] of increases) {
        const slot = allocationsByKey.get(key);
        if (!slot) {
          throw new ApiError(
            "INVALID_INPUT",
            "This item is no longer allocated on the order",
          );
        }
        const used = usage.get(key)?.requested ?? 0;
        if (used + increase > slot.limit) {
          throw new ApiError(
            "INVALID_INPUT",
            "Restoring these item requests would exceed the order's allocation",
          );
        }
      }
    }

    await repos.assignedItems.updateStatusByIds({
      ids: toUpdate.map((row) => row.id),
      status: target,
    });
    if (target === "declined" && reviewNote !== undefined) {
      for (const row of toUpdate) {
        await repos.assignedItems.setReviewNote({ id: row.id, reviewNote });
      }
    }
    for (const row of toUpdate) {
      await recordUserActivity(repos, {
        workspaceId: order.workspaceId,
        eventId: order.eventId,
        actorUserId,
        type: ACTIVITY_BY_TARGET[target],
        summary: formatOrderDisplayCode(order.displayNumber),
        targetType: "assigned_item",
        targetId: row.id,
        metadata: {
          order_id: order.id,
          scope: row.scope,
          status: { from: row.status, to: target },
          ...(target === "declined" && reviewNote
            ? { review_note: { changed: true } }
            : {}),
        },
      });
    }
    return repos.orders.findById(order.id);
  });

  return toOrderParent(updated ?? order);
};
