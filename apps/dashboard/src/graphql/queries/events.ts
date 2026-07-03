import { EventListItemFragment } from "@/graphql/fragments/event-list-item";
import { graphql } from "@/lib/graphql";

/** Fetches the first Events index page for a workspace route. */
const EventsIndexQueryDocument = graphql(
  `
    query EventsIndex(
      $workspaceSlug: String!
      $filter: EventsFilter
      $sort: EventsSort
      $first: Int
      $after: String
    ) {
      events(
        workspaceSlug: $workspaceSlug
        filter: $filter
        sort: $sort
        first: $first
        after: $after
      ) {
        edges {
          cursor
          node {
            ...EventListItem
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
        totalCount
      }
    }
  `,
  [EventListItemFragment],
);

export const EventsIndexQuery = graphql.persisted<
  typeof EventsIndexQueryDocument
>("EventsIndex", EventsIndexQueryDocument);
