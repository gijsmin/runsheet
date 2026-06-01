import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

export const ArchivePartnerContactMutation = graphql(
  `
    mutation ArchivePartnerContact($contactId: ID!) {
      archivePartnerContact(contactId: $contactId) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);
