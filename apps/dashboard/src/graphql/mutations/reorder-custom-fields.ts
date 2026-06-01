import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

export const ReorderCustomFieldsMutation = graphql(
  `
    mutation ReorderCustomFields($guestlistId: ID!, $input: ReorderCustomFieldsInput!) {
      reorderCustomFields(guestlistId: $guestlistId, input: $input) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);
