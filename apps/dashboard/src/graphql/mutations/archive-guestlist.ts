import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

export const ArchiveGuestlistMutation = graphql(
  `
    mutation ArchiveGuestlist($guestlistId: ID!) {
      archiveGuestlist(guestlistId: $guestlistId) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);
