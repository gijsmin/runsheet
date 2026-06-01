import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

export const UpdatePartnerContactMutation = graphql(
  `
    mutation UpdatePartnerContact(
      $contactId: ID!
      $input: UpdatePartnerContactInput!
    ) {
      updatePartnerContact(contactId: $contactId, input: $input) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);
