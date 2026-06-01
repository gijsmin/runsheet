import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

export const RestorePartnerMutation = graphql(
  `
    mutation RestorePartner($partnerId: ID!) {
      restorePartner(partnerId: $partnerId) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);
