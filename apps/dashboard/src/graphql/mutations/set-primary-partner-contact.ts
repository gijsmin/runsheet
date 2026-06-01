import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

export const SetPrimaryPartnerContactMutation = graphql(
  `
    mutation SetPrimaryPartnerContact($contactId: ID!) {
      setPrimaryPartnerContact(contactId: $contactId) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);
