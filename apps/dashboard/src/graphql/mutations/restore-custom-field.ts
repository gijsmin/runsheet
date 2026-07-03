import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

const RestoreCustomFieldMutationDocument = graphql(
  `
    mutation RestoreCustomField($customFieldId: ID!) {
      restoreCustomField(customFieldId: $customFieldId) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);

export const RestoreCustomFieldMutation = graphql.persisted<
  typeof RestoreCustomFieldMutationDocument
>("RestoreCustomField", RestoreCustomFieldMutationDocument);
