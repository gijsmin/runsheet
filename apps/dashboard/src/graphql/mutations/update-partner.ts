import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

export const UpdatePartnerMutation = graphql(
  `
    mutation UpdatePartner($partnerId: ID!, $input: UpdatePartnerInput!) {
      updatePartner(partnerId: $partnerId, input: $input) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);
