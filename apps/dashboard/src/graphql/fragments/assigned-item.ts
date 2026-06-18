import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/**
 * A single internal assigned-item row (one row = one unit). Carries the full
 * lifecycle `status` plus `createdBy`/`updatedAt` and the 0035 issuing fields
 * (`issuedAt`/`issueSource`/`issuedBy`; `issuedAt IS NULL` = not issued). The
 * dashboard hides revoked from the default view client-side.
 */
export const AssignedItemFragment = graphql(
  `
    fragment AssignedItem on AssignedItem {
      id
      status
      createdAt
      updatedAt
      issuedAt
      issueSource
      issuedBy {
        id
        firstName
        lastName
      }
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
