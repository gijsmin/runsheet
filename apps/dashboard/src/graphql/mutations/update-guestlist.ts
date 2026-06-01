import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

export const UpdateGuestlistMutation = graphql(
  `
    mutation UpdateGuestlist($guestlistId: ID!, $input: UpdateGuestlistInput!) {
      updateGuestlist(guestlistId: $guestlistId, input: $input) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);
