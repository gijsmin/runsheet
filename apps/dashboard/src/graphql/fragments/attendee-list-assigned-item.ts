import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/**
 * Light assigned-item selection for attendee list surfaces. Intentionally
 * narrower than `AssignedItem` (no issuedAt/createdBy/description).
 */
export const AttendeeListAssignedItemFragment = graphql(
  `
    fragment AttendeeListAssignedItem on AssignedItem {
      id
      status
      createdAt
      item {
        id
        name
        category
        color
        icon
        status
      }
      eventDate {
        ...EventDateFields
      }
    }
  `,
  [EventDateFieldsFragment],
);
