import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

const ReorderCustomFieldsMutationDocument = graphql(
  `
    mutation ReorderCustomFields($guestlistId: ID!, $input: ReorderCustomFieldsInput!) {
      reorderCustomFields(guestlistId: $guestlistId, input: $input) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);

export const ReorderCustomFieldsMutation = graphql.persisted<
  typeof ReorderCustomFieldsMutationDocument
>("ReorderCustomFields", ReorderCustomFieldsMutationDocument);
