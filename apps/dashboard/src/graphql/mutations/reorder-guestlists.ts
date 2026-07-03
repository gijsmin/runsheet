import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

const ReorderGuestlistsMutationDocument = graphql(
  `
    mutation ReorderGuestlists($eventId: ID!, $input: ReorderGuestlistsInput!) {
      reorderGuestlists(eventId: $eventId, input: $input) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);

export const ReorderGuestlistsMutation = graphql.persisted<
  typeof ReorderGuestlistsMutationDocument
>("ReorderGuestlists", ReorderGuestlistsMutationDocument);
