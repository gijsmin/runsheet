import { EmailPreferenceFragment } from "@/graphql/fragments/email-preference";
import { graphql } from "@/lib/graphql";

const MyEmailPreferencesQueryDocument = graphql(
  `
    query MyEmailPreferences {
      myEmailPreferences {
        ...EmailPreferenceFields
      }
    }
  `,
  [EmailPreferenceFragment],
);

export const MyEmailPreferencesQuery = graphql.persisted<
  typeof MyEmailPreferencesQueryDocument
>("MyEmailPreferences", MyEmailPreferencesQueryDocument);
