import { EmailPreferenceFragment } from "@/graphql/fragments/email-preference";
import { graphql } from "@/lib/graphql";

export const UpdateEmailPreferencesMutation = graphql(
  `
    mutation UpdateEmailPreferences($input: UpdateEmailPreferencesInput!) {
      updateEmailPreferences(input: $input) {
        ...EmailPreferenceFields
      }
    }
  `,
  [EmailPreferenceFragment],
);
