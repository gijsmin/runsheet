import { AttendeeListItemFragment } from "@/graphql/fragments/attendee-list-item";
import { graphql } from "@/lib/graphql";

/**
 * Resolves an attendee by its rendered display ID. The frontend parses the
 * rendered ID (`CRW-42`) with `parseAttendeeDisplayId` and resolves by
 * `(eventId, displayNumber)`; the prefix is informational only.
 */
export const AttendeeByDisplayNumberQuery = graphql(
  `
    query AttendeeByDisplayNumber(
      $eventId: ID!
      $displayNumber: Int!
      $includeAssignedItems: Boolean! = false
    ) {
      attendeeByDisplayNumber(eventId: $eventId, displayNumber: $displayNumber) {
        ...AttendeeListItem
        assignedItems @include(if: $includeAssignedItems) {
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
            id
            startsAt
            endsAt
            name
            isShowDay
          }
        }
      }
    }
  `,
  [AttendeeListItemFragment],
);
