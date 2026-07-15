import type { MutationResolvers } from "@generated/resolvers";
import { recordAssignedItemApproved } from "../activity";
import { applyAssignedItemsStatus } from "../helpers/assigned-item-status";

/**
 * Approves a batch of assigned items (`item.approve`): sets `status = approved`,
 * bumps `updated_at`, and writes one `assigned_item.approved` activity row per
 * item. The frontend sends only the eligible (non-approved, non-revoked) ids of
 * a grouped row; the batch must belong to a single attendee/event.
 */
export const approveAssignedItemsResolver: NonNullable<
  MutationResolvers["approveAssignedItems"]
> = (_parent, { assignedItemIds, clientOperationId }, ctx) =>
  applyAssignedItemsStatus(ctx, {
    assignedItemIds,
    clientOperationId,
    status: "approved",
    record: recordAssignedItemApproved,
  });
