import type { MutationResolvers } from "@generated/resolvers";
import { recordAssignedItemRevoked } from "../activity";
import { applyAssignedItemsStatus } from "../helpers/assigned-item-status";

/**
 * Revokes a batch of assigned items (`item.approve`): sets `status = revoked`,
 * bumps `updated_at`, and writes one `assigned_item.revoked` activity row per
 * item. Revoke is NOT a delete — the rows remain and the dashboard surfaces
 * them only under the explicit Revoked filter. The frontend sends the non-
 * revoked ids of a grouped row; the batch must belong to a single attendee/event.
 */
export const revokeAssignedItemsResolver: NonNullable<
  MutationResolvers["revokeAssignedItems"]
> = (_parent, { assignedItemIds, clientOperationId }, ctx) =>
  applyAssignedItemsStatus(ctx, {
    assignedItemIds,
    clientOperationId,
    status: "revoked",
    record: recordAssignedItemRevoked,
  });
