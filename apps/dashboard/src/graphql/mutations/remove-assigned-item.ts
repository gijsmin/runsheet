import { AttendeeDetailFragment } from "@/graphql/fragments/attendee-detail";
import { graphql } from "@/lib/graphql";

export const RemoveAssignedItemMutation = graphql(
  `
    mutation RemoveAssignedItem($assignedItemId: ID!) {
      removeAssignedItem(assignedItemId: $assignedItemId) {
        ...AttendeeDetail
      }
    }
  `,
  [AttendeeDetailFragment],
);
