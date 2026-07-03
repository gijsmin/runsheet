import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

const CreateGuestlistMutationDocument = graphql(
  `
    mutation CreateGuestlist($eventId: ID!, $input: CreateGuestlistInput!) {
      createGuestlist(eventId: $eventId, input: $input) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);

export const CreateGuestlistMutation = graphql.persisted<
  typeof CreateGuestlistMutationDocument
>("CreateGuestlist", CreateGuestlistMutationDocument);
