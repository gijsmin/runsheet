import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

export const ReorderGuestlistsMutation = graphql(
  `
    mutation ReorderGuestlists($eventId: ID!, $input: ReorderGuestlistsInput!) {
      reorderGuestlists(eventId: $eventId, input: $input) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);
