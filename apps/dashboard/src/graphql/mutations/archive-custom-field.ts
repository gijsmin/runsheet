import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

const ArchiveCustomFieldMutationDocument = graphql(
  `
    mutation ArchiveCustomField($customFieldId: ID!) {
      archiveCustomField(customFieldId: $customFieldId) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);

export const ArchiveCustomFieldMutation = graphql.persisted<
  typeof ArchiveCustomFieldMutationDocument
>("ArchiveCustomField", ArchiveCustomFieldMutationDocument);
