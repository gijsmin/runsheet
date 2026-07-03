import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

const UpdateGuestlistMutationDocument = graphql(
  `
    mutation UpdateGuestlist($guestlistId: ID!, $input: UpdateGuestlistInput!) {
      updateGuestlist(guestlistId: $guestlistId, input: $input) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);

export const UpdateGuestlistMutation = graphql.persisted<
  typeof UpdateGuestlistMutationDocument
>("UpdateGuestlist", UpdateGuestlistMutationDocument);
