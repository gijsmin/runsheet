import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

const UpdatePartnerMutationDocument = graphql(
  `
    mutation UpdatePartner($partnerId: ID!, $input: UpdatePartnerInput!) {
      updatePartner(partnerId: $partnerId, input: $input) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);

export const UpdatePartnerMutation = graphql.persisted<
  typeof UpdatePartnerMutationDocument
>("UpdatePartner", UpdatePartnerMutationDocument);
