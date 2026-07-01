import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/**
 * A single internal assigned-item row (one row = one unit). Carries the full
 * lifecycle `status` plus `createdBy`/`updatedAt`. Of the 0035 issuing fields,
 * only `issuedAt` drives client behavior (`issuedAt IS NULL` = not issued, which
 * splits issued vs issuable). The dashboard hides revoked from the default view
 * client-side.
 */
export const AssignedItemFragment = graphql(
  `
    fragment AssignedItem on AssignedItem {
      id
      status
      createdAt
      updatedAt
      issuedAt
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
