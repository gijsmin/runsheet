import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

const UpdatePartnerContactMutationDocument = graphql(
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

export const UpdatePartnerContactMutation = graphql.persisted<
  typeof UpdatePartnerContactMutationDocument
>("UpdatePartnerContact", UpdatePartnerContactMutationDocument);
