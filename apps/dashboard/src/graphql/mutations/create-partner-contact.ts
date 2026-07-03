import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

const CreatePartnerContactMutationDocument = graphql(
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

export const CreatePartnerContactMutation = graphql.persisted<
  typeof CreatePartnerContactMutationDocument
>("CreatePartnerContact", CreatePartnerContactMutationDocument);
