import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/** Both directions gated by `item.issue`; the backend skips ineligible rows. */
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
