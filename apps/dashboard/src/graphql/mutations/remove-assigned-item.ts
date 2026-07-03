import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

const RemoveAssignedItemMutationDocument = graphql(
  `
    mutation RemoveAssignedItem($assignedItemId: ID!) {
      removeAssignedItem(assignedItemId: $assignedItemId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);

export const RemoveAssignedItemMutation = graphql.persisted<
  typeof RemoveAssignedItemMutationDocument
>("RemoveAssignedItem", RemoveAssignedItemMutationDocument);
