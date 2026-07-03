import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

const UpdateCustomFieldMutationDocument = graphql(
  `
    mutation UpdateCustomField($customFieldId: ID!, $input: UpdateCustomFieldInput!) {
      updateCustomField(customFieldId: $customFieldId, input: $input) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);

export const UpdateCustomFieldMutation = graphql.persisted<
  typeof UpdateCustomFieldMutationDocument
>("UpdateCustomField", UpdateCustomFieldMutationDocument);
