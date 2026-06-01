import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

export const ArchiveCustomFieldMutation = graphql(
  `
    mutation ArchiveCustomField($customFieldId: ID!) {
      archiveCustomField(customFieldId: $customFieldId) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);
