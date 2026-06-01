import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

export const CreateCustomFieldMutation = graphql(
  `
    mutation CreateCustomField($guestlistId: ID!, $input: CreateCustomFieldInput!) {
      createCustomField(guestlistId: $guestlistId, input: $input) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);
