import { AttendeeListItemFragment } from "@/graphql/fragments/attendee-list-item";
import { graphql } from "@/lib/graphql";

/**
 * Loads one page of the event's attendee connection by canonical event UUID.
 *
 * `groupCounts` are facet counts for the active non-status filter state
 * (server-computed, not derived from loaded rows); `totalCount`/`pageInfo` back
 * the list hook's cursor-paginated load-more. The rows connection is the source
 * of truth for which rows render.
 */
export const EventAttendeesQuery = graphql(
  `
    query EventAttendees(
      $eventId: ID!
      $filter: AttendeesFilter
      $first: Int
      $after: String
      $includeAssignedItems: Boolean! = false
    ) {
      event(id: $eventId) {
        id
        attendees(filter: $filter, first: $first, after: $after) {
          totalCount
          groupCounts {
            status
            count
          }
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            cursor
            node {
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
        }
      }
    }
  `,
  [AttendeeListItemFragment],
);
