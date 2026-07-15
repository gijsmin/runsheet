import type { MutationResolvers } from "@generated/resolvers";
import { applyUndoIssueAssignedItems } from "../helpers/assigned-item-issuing";

/**
 * Reverses issuing on a group of assigned items (`item.issue`): clears `issued_*`
 * and records `assigned_item.issue_undone` per row. Rows that are not currently
 * issued are skipped. Never deletes rows or touches the check-in record.
 */
export const undoIssueAssignedItemsResolver: NonNullable<
  MutationResolvers["undoIssueAssignedItems"]
> = (_parent, { assignedItemIds, clientOperationId }, ctx) =>
  applyUndoIssueAssignedItems(ctx, {
    assignedItemIds,
    clientOperationId,
    rejectIneligible: false,
  });
