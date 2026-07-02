import { PartnerRowFieldsFragment } from "@/graphql/fragments/partner-row";
import { graphql } from "@/lib/graphql";

/** Full partner detail for the drawer: every row field plus notes. */
export const PartnerDetailFieldsFragment = graphql(
  `
    fragment PartnerDetailFields on Partner {
      ...PartnerRowFields
      notes
    }
  `,
  [PartnerRowFieldsFragment],
);
