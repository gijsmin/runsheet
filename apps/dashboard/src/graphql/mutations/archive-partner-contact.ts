import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

const ArchivePartnerContactMutationDocument = graphql(
  `
    mutation ArchivePartnerContact($contactId: ID!) {
      archivePartnerContact(contactId: $contactId) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);

export const ArchivePartnerContactMutation = graphql.persisted<
  typeof ArchivePartnerContactMutationDocument
>("ArchivePartnerContact", ArchivePartnerContactMutationDocument);
