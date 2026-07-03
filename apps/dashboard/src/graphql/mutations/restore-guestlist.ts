import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

const RestoreGuestlistMutationDocument = graphql(
  `
    mutation RestoreGuestlist($guestlistId: ID!) {
      restoreGuestlist(guestlistId: $guestlistId) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);

export const RestoreGuestlistMutation = graphql.persisted<
  typeof RestoreGuestlistMutationDocument
>("RestoreGuestlist", RestoreGuestlistMutationDocument);
