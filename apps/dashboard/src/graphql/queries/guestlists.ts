import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

const GuestlistsQueryDocument = graphql(
  `
    query Guestlists($eventId: ID!, $filter: GuestlistsFilter) {
      guestlists(eventId: $eventId, filter: $filter) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);

export const GuestlistsQuery = graphql.persisted<
  typeof GuestlistsQueryDocument
>("Guestlists", GuestlistsQueryDocument);
