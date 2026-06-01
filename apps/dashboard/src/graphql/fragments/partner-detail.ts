import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

/** Full partner detail for the drawer: every scalar field plus the contact list. */
export const PartnerDetailFieldsFragment = graphql(
  `
    fragment PartnerDetailFields on Partner {
      id
      name
      type
      status
      website
      emailDomain
      phone
      notes
      createdAt
      updatedAt
      contacts {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);
