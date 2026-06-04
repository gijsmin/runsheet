import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/**
 * Batch assigned-item status transitions (gated by `item.approve`). Each takes
 * the assigned-item ids of one grouped row and returns the refreshed attendee.
 */
export const ApproveAssignedItemsMutation = graphql(
  `
    mutation ApproveAssignedItems($assignedItemIds: [ID!]!) {
      approveAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const DeclineAssignedItemsMutation = graphql(
  `
    mutation DeclineAssignedItems($assignedItemIds: [ID!]!) {
      declineAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const RevokeAssignedItemsMutation = graphql(
  `
    mutation RevokeAssignedItems($assignedItemIds: [ID!]!) {
      revokeAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const RestoreAssignedItemsMutation = graphql(
  `
    mutation RestoreAssignedItems($assignedItemIds: [ID!]!) {
      restoreAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
