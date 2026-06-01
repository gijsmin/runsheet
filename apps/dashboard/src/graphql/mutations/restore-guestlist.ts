import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

export const RestoreGuestlistMutation = graphql(
  `
    mutation RestoreGuestlist($guestlistId: ID!) {
      restoreGuestlist(guestlistId: $guestlistId) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);
