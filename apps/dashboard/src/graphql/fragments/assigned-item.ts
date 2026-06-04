import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/**
 * A single internal assigned-item row (one row = one unit). Carries the full
 * lifecycle `status` plus `createdBy`/`updatedAt`; issuing/download fields stay
 * out of scope. The dashboard hides revoked from the default view client-side.
 */
export const AssignedItemFragment = graphql(
  `
    fragment AssignedItem on AssignedItem {
      id
      status
      createdAt
      updatedAt
      createdBy {
        id
        firstName
        lastName
      }
      item {
        id
        name
        description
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
