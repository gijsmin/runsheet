import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

export const RestorePartnerContactMutation = graphql(
  `
    mutation RestorePartnerContact($contactId: ID!) {
      restorePartnerContact(contactId: $contactId) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);
