import { GuestlistFieldsFragment } from "@/graphql/fragments/guestlist";
import { graphql } from "@/lib/graphql";

const ArchiveGuestlistMutationDocument = graphql(
  `
    mutation ArchiveGuestlist($guestlistId: ID!) {
      archiveGuestlist(guestlistId: $guestlistId) {
        ...GuestlistFields
      }
    }
  `,
  [GuestlistFieldsFragment],
);

export const ArchiveGuestlistMutation = graphql.persisted<
  typeof ArchiveGuestlistMutationDocument
>("ArchiveGuestlist", ArchiveGuestlistMutationDocument);
