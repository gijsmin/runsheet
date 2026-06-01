import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

export const CreatePartnerContactMutation = graphql(
  `
    mutation CreatePartnerContact(
      $partnerId: ID!
      $input: CreatePartnerContactInput!
    ) {
      createPartnerContact(partnerId: $partnerId, input: $input) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);
