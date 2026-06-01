import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

export const ItemFieldsFragment = graphql(
  `
    fragment ItemFields on Item {
      id
      name
      description
      category
      appliesToMode
      assignmentScope
      quantityLimitMode
      quantityLimit
      color
      icon
      sortOrder
      status
      dates {
        ...EventDateFields
      }
      targetGuestlists {
        id
        name
        status
      }
      dateLimits {
        eventDate {
          id
        }
        limit
      }
      createdAt
      updatedAt
    }
  `,
  [EventDateFieldsFragment],
);
