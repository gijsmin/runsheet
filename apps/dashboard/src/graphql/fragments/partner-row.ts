import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

/**
 * Partner list-row fields. Selects `contacts` so the row can derive the contact
 * count and primary contact; every partner-viewing role also holds
 * `partner.contacts.view`, so the selection is safe.
 */
export const PartnerRowFieldsFragment = graphql(
  `
    fragment PartnerRowFields on Partner {
      id
      name
      type
      status
      website
      emailDomain
      phone
      updatedAt
      createdAt
      contacts {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);
