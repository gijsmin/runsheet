import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

const RestorePartnerContactMutationDocument = graphql(
  `
    mutation RestorePartnerContact($contactId: ID!) {
      restorePartnerContact(contactId: $contactId) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);

export const RestorePartnerContactMutation = graphql.persisted<
  typeof RestorePartnerContactMutationDocument
>("RestorePartnerContact", RestorePartnerContactMutationDocument);
