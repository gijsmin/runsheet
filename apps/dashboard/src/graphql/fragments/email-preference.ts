import { graphql } from "@/lib/graphql";

export const EmailPreferenceFragment = graphql(`
  fragment EmailPreferenceFields on EmailPreference {
    emailType
    enabled
    mandatory
    category
  }
`);
