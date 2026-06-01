import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

export const UpdateCustomFieldMutation = graphql(
  `
    mutation UpdateCustomField($customFieldId: ID!, $input: UpdateCustomFieldInput!) {
      updateCustomField(customFieldId: $customFieldId, input: $input) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);
