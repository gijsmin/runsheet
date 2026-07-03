import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

const ArchivePartnerMutationDocument = graphql(
  `
    mutation ArchivePartner($partnerId: ID!) {
      archivePartner(partnerId: $partnerId) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);

export const ArchivePartnerMutation = graphql.persisted<
  typeof ArchivePartnerMutationDocument
>("ArchivePartner", ArchivePartnerMutationDocument);
