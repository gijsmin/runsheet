import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

export const CreateGuestlistMutation = graphql(
  `
    mutation CreateGuestlist($eventId: ID!, $input: CreateGuestlistInput!) {
      createGuestlist(eventId: $eventId, input: $input) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);
