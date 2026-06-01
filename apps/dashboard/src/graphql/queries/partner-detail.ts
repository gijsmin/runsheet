import { PartnerDetailFieldsFragment } from "@/graphql/fragments/partner-detail";
import { graphql } from "@/lib/graphql";

export const PartnerDetailQuery = graphql(
  `
    query PartnerDetail($id: ID!) {
      partner(id: $id) {
        ...PartnerDetailFields
      }
    }
  `,
  [PartnerDetailFieldsFragment],
);
