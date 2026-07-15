import type { MutationResolvers } from "@generated/resolvers";
import { applyIssueAssignedItems } from "../helpers/assigned-item-issuing";

/**
 * Issues a group of assigned items (`item.issue`, issue_source = internal). The
 * frontend expands "issue remaining" to the concrete ids; ineligible rows
 * (pending / declined / revoked / already issued) are skipped, and the returned
 * attendee reflects which rows are now issued.
 */
export const issueAssignedItemsResolver: NonNullable<
  MutationResolvers["issueAssignedItems"]
> = (_parent, { assignedItemIds, clientOperationId }, ctx) =>
  applyIssueAssignedItems(ctx, {
    assignedItemIds,
    clientOperationId,
    rejectIneligible: false,
  });
