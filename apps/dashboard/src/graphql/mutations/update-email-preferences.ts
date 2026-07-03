import { EmailPreferenceFragment } from "@/graphql/fragments/email-preference";
import { graphql } from "@/lib/graphql";

const UpdateEmailPreferencesMutationDocument = graphql(
  `
    mutation UpdateEmailPreferences($input: UpdateEmailPreferencesInput!) {
      updateEmailPreferences(input: $input) {
        ...EmailPreferenceFields
      }
    }
  `,
  [EmailPreferenceFragment],
);

export const UpdateEmailPreferencesMutation = graphql.persisted<
  typeof UpdateEmailPreferencesMutationDocument
>("UpdateEmailPreferences", UpdateEmailPreferencesMutationDocument);
