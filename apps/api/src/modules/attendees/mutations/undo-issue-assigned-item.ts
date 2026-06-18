import type { MutationResolvers } from "@generated/resolvers";
import { applyUndoIssueAssignedItems } from "../helpers/assigned-item-issuing";

/**
 * Reverses issuing on a single assigned item (`item.issue`): clears `issued_*`
 * and records `assigned_item.issue_undone`. Rejects a row that is not currently
 * issued. Never deletes the row or touches the check-in record.
 */
export const undoIssueAssignedItemResolver: NonNullable<
  MutationResolvers["undoIssueAssignedItem"]
> = (_parent, { assignedItemId }, ctx) =>
  applyUndoIssueAssignedItems(ctx, {
    assignedItemIds: [assignedItemId],
    rejectIneligible: true,
  });
