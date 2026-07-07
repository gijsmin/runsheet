import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { ItemFieldsFragment } from "@/graphql/fragments/item";
import { graphql } from "@/lib/graphql";

/**
 * Fetches the Items management surface data. Also loads the event's active
 * guestlists so the Rules tab can render the targeting picker without a
 * second round trip.
 */
const EventItemsQueryDocument = graphql(
  `
    query EventItems(
      $workspaceSlug: String!
      $eventSlug: String!
      $eventId: ID!
      $itemsFilter: ItemsFilter
    ) {
      eventBySlug(workspaceSlug: $workspaceSlug, eventSlug: $eventSlug) {
        id
        slug
        name
        location
        timezone
        status
        permissions
        dates {
          ...EventDateFields
        }
        items(filter: $itemsFilter) {
          ...ItemFields
        }
      }
      guestlists(eventId: $eventId) {
        id
        name
        color
        status
        sortOrder
        customFields {
          ...CustomFieldFields
        }
      }
    }
  `,
  [EventDateFieldsFragment, ItemFieldsFragment, CustomFieldFieldsFragment],
);

export const EventItemsQuery = graphql.persisted<
  typeof EventItemsQueryDocument
>("EventItems", EventItemsQueryDocument);
