import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

/**
 * A per-(attendee, field) custom-field value for the Overview tab. The backend
 * only returns values for fields on the attendee's current guestlist; values
 * for fields outside it are preserved server-side but hidden here.
 */
export const AttendeeCustomFieldValueFragment = graphql(
  `
    fragment AttendeeCustomFieldValue on AttendeeCustomFieldValue {
      id
      value
      customField {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);
