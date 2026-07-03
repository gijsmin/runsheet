import { PartnerContactFieldsFragment } from "@/graphql/fragments/partner-contact";
import { graphql } from "@/lib/graphql";

const SetPrimaryPartnerContactMutationDocument = graphql(
  `
    mutation SetPrimaryPartnerContact($contactId: ID!) {
      setPrimaryPartnerContact(contactId: $contactId) {
        ...PartnerContactFields
      }
    }
  `,
  [PartnerContactFieldsFragment],
);

export const SetPrimaryPartnerContactMutation = graphql.persisted<
  typeof SetPrimaryPartnerContactMutationDocument
>("SetPrimaryPartnerContact", SetPrimaryPartnerContactMutationDocument);
