import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

/** Batch assigned-item status transitions, all gated by `item.approve`. */
const ApproveAssignedItemsMutationDocument = graphql(
  `
    mutation ApproveAssignedItems($assignedItemIds: [ID!]!) {
      approveAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const ApproveAssignedItemsMutation = graphql.persisted<
  typeof ApproveAssignedItemsMutationDocument
>("ApproveAssignedItems", ApproveAssignedItemsMutationDocument);

const DeclineAssignedItemsMutationDocument = graphql(
  `
    mutation DeclineAssignedItems($assignedItemIds: [ID!]!) {
      declineAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const DeclineAssignedItemsMutation = graphql.persisted<
  typeof DeclineAssignedItemsMutationDocument
>("DeclineAssignedItems", DeclineAssignedItemsMutationDocument);

const RevokeAssignedItemsMutationDocument = graphql(
  `
    mutation RevokeAssignedItems($assignedItemIds: [ID!]!) {
      revokeAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const RevokeAssignedItemsMutation = graphql.persisted<
  typeof RevokeAssignedItemsMutationDocument
>("RevokeAssignedItems", RevokeAssignedItemsMutationDocument);

const RestoreAssignedItemsMutationDocument = graphql(
  `
    mutation RestoreAssignedItems($assignedItemIds: [ID!]!) {
      restoreAssignedItems(assignedItemIds: $assignedItemIds) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const RestoreAssignedItemsMutation = graphql.persisted<
  typeof RestoreAssignedItemsMutationDocument
>("RestoreAssignedItems", RestoreAssignedItemsMutationDocument);
