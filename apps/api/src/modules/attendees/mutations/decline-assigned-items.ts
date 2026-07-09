import type { MutationResolvers } from "@generated/resolvers";
import { recordAssignedItemDeclined } from "../activity";
import { applyAssignedItemsStatus } from "../helpers/assigned-item-status";

/**
 * Declines a batch of assigned items (`item.approve`): sets `status = declined`,
 * bumps `updated_at`, and writes one `assigned_item.declined` activity row per
 * item. The frontend sends only the eligible (non-declined, non-revoked) ids of
 * a grouped row; the batch must belong to a single attendee/event.
 */
export const declineAssignedItemsResolver: NonNullable<
  MutationResolvers["declineAssignedItems"]
> = (_parent, { assignedItemIds, reviewNote }, ctx) =>
  applyAssignedItemsStatus(ctx, {
    assignedItemIds,
    status: "declined",
    record: recordAssignedItemDeclined,
    ...(reviewNote !== undefined ? { reviewNote } : {}),
  });
