import type { MutationResolvers } from "@generated/resolvers";
import { applyIssueAssignedItems } from "../helpers/assigned-item-issuing";

/**
 * Issues a single assigned item (`item.issue`, issue_source = internal). Rejects
 * an ineligible row (not approved, already issued, declined/revoked).
 */
export const issueAssignedItemResolver: NonNullable<
  MutationResolvers["issueAssignedItem"]
> = (_parent, { assignedItemId }, ctx) =>
  applyIssueAssignedItems(ctx, {
    assignedItemIds: [assignedItemId],
    rejectIneligible: true,
  });
