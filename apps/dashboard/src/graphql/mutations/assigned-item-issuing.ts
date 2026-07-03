import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/** Both directions gated by `item.issue`; the backend skips ineligible rows. */
const IssueAssignedItemsMutationDocument = graphql(
  `
    mutation IssueAssignedItems($assignedItemIds: [ID!]!) {
      issueAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const IssueAssignedItemsMutation = graphql.persisted<
  typeof IssueAssignedItemsMutationDocument
>("IssueAssignedItems", IssueAssignedItemsMutationDocument);

const UndoIssueAssignedItemsMutationDocument = graphql(
  `
    mutation UndoIssueAssignedItems($assignedItemIds: [ID!]!) {
      undoIssueAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const UndoIssueAssignedItemsMutation = graphql.persisted<
  typeof UndoIssueAssignedItemsMutationDocument
>("UndoIssueAssignedItems", UndoIssueAssignedItemsMutationDocument);
