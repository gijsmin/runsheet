import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/**
 * Item issuing (0035), gated by `item.issue` (the key gates both directions).
 * Each takes the assigned-item ids of a cell/group and returns the refreshed
 * attendee. The grouped backend mutation skips ineligible rows; the UI only ever
 * passes issuable ids (issue) or issued ids (undo), computed from the grouper.
 */
export const IssueAssignedItemsMutation = graphql(
  `
    mutation IssueAssignedItems($assignedItemIds: [ID!]!) {
      issueAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const UndoIssueAssignedItemsMutation = graphql(
  `
    mutation UndoIssueAssignedItems($assignedItemIds: [ID!]!) {
      undoIssueAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
