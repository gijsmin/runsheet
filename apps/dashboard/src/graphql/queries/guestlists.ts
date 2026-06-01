import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

export const GuestlistsQuery = graphql(
  `
    query Guestlists($eventId: ID!, $filter: GuestlistsFilter) {
      guestlists(eventId: $eventId, filter: $filter) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);
