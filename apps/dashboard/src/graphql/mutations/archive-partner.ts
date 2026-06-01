import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

export const ArchivePartnerMutation = graphql(
  `
    mutation ArchivePartner($partnerId: ID!) {
      archivePartner(partnerId: $partnerId) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);
