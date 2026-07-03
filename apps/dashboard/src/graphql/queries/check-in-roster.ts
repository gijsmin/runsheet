import { CheckInRosterRowFragment } from "@/graphql/fragments/check-in-roster-row";
import { graphql } from "@/lib/graphql";

/**
 * Server-filtered, cursor-paginated check-in roster (0035). `facets` and the
 * per-row remark/item-progress counts are server-derived; `totalCount` is the
 * fully-filtered result count. Rows stay light (no full assigned items).
 */
const CheckInRosterQueryDocument = graphql(
  `
    query CheckInRoster(
      $eventId: ID!
      $filter: CheckInRosterFilter
      $first: Int
      $after: String
    ) {
      event(id: $eventId) {
        id
        checkInRoster(filter: $filter, first: $first, after: $after) {
          totalCount
          facets {
            total
            checkedIn
            notCheckedIn
            issues
            attending
            notAttending
          }
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            cursor
            remarkCount
            itemSummary {
              assigned
              issued
              issuable
            }
            node {
              ...CheckInRosterRow
            }
          }
        }
      }
    }
  `,
  [CheckInRosterRowFragment],
);

export const CheckInRosterQuery = graphql.persisted<
  typeof CheckInRosterQueryDocument
>("CheckInRoster", CheckInRosterQueryDocument);
