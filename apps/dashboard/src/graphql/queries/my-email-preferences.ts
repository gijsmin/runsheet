import { EmailPreferenceFragment } from "@/graphql/fragments/email-preference";
import { graphql } from "@/lib/graphql";

export const MyEmailPreferencesQuery = graphql(
  `
    query MyEmailPreferences {
      myEmailPreferences {
        ...EmailPreferenceFields
      }
    }
  `,
  [EmailPreferenceFragment],
);
