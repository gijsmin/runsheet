import { EventDateFieldsFragment } from "@/graphql/fragments/event-date";
import { graphql } from "@/lib/graphql";

/** Reusable event fields rendered by workspace event lists. */
export const EventListItemFragment = graphql(
  `
    fragment EventListItem on Event {
      id
      slug
      name
      description
      location
      timezone
      status
      scheduleState
      permissions
      attendeeCount
      dates {
        ...EventDateFields
      }
      updatedAt
    }
  `,
  [EventDateFieldsFragment],
);
