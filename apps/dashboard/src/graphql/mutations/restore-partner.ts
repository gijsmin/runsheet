import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

const RestorePartnerMutationDocument = graphql(
  `
    mutation RestorePartner($partnerId: ID!) {
      restorePartner(partnerId: $partnerId) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);

export const RestorePartnerMutation = graphql.persisted<
  typeof RestorePartnerMutationDocument
>("RestorePartner", RestorePartnerMutationDocument);
