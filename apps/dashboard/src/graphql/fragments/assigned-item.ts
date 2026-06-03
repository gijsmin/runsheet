import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/**
 * A single internal assigned-item row (one row = one unit) for the Overview
 * assigned-items section. Exposes no issuing/download fields — `0029`
 * assign/remove only.
 */
export const AssignedItemFragment = graphql(
  `
    fragment AssignedItem on AssignedItem {
      id
      status
      createdAt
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
