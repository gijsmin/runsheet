import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

const PartnerDetailQueryDocument = graphql(
  `
    query PartnerDetail($id: ID!) {
      partner(id: $id) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);

export const PartnerDetailQuery = graphql.persisted<
  typeof PartnerDetailQueryDocument
>("PartnerDetail", PartnerDetailQueryDocument);
