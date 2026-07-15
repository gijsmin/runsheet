import type { MutationResolvers } from "@generated/resolvers";
import { recordAssignedItemRestored } from "../activity";
import { applyAssignedItemsStatus } from "../helpers/assigned-item-status";

/**
 * Restores a batch of revoked assigned items (`item.approve`): sets
 * `status = pending` so they re-enter review (never directly back to approved),
 * bumps `updated_at`, and writes one `assigned_item.restored` activity row per
 * item. The frontend sends only the revoked ids of a grouped row; the batch must
 * belong to a single attendee/event.
 */
export const restoreAssignedItemsResolver: NonNullable<
  MutationResolvers["restoreAssignedItems"]
> = (_parent, { assignedItemIds, clientOperationId }, ctx) =>
  applyAssignedItemsStatus(ctx, {
    assignedItemIds,
    clientOperationId,
    status: "pending",
    record: recordAssignedItemRestored,
  });
