import { AttendeeListAssignedItemFragment } from "@/graphql/fragments/attendee-list-assigned-item";
import { AttendeeListItemFragment } from "@/graphql/fragments/attendee-list-item";
import { graphql } from "@/lib/graphql";

/**
 * Resolves an attendee by its rendered display ID. The frontend parses the
 * rendered ID (`CRW-42`) with `parseAttendeeDisplayId` and resolves by
 * `(eventId, displayNumber)`; the prefix is informational only.
 */
const AttendeeByDisplayNumberQueryDocument = graphql(
  `
    query AttendeeByDisplayNumber(
      $eventId: ID!
      $displayNumber: Int!
      $includeAssignedItems: Boolean! = false
    ) {
      attendeeByDisplayNumber(eventId: $eventId, displayNumber: $displayNumber) {
        ...AttendeeListItem
        assignedItems @include(if: $includeAssignedItems) {
          ...AttendeeListAssignedItem
        }
      }
    }
  `,
  [AttendeeListItemFragment, AttendeeListAssignedItemFragment],
);

export const AttendeeByDisplayNumberQuery = graphql.persisted<
  typeof AttendeeByDisplayNumberQueryDocument
>("AttendeeByDisplayNumber", AttendeeByDisplayNumberQueryDocument);
