import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

export const RestoreCustomFieldMutation = graphql(
  `
    mutation RestoreCustomField($customFieldId: ID!) {
      restoreCustomField(customFieldId: $customFieldId) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);
