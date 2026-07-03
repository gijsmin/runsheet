import { CustomFieldFieldsFragment } from "@/graphql/fragments/custom-field";
import { graphql } from "@/lib/graphql";

const CreateCustomFieldMutationDocument = graphql(
  `
    mutation CreateCustomField($guestlistId: ID!, $input: CreateCustomFieldInput!) {
      createCustomField(guestlistId: $guestlistId, input: $input) {
        ...CustomFieldFields
      }
    }
  `,
  [CustomFieldFieldsFragment],
);

export const CreateCustomFieldMutation = graphql.persisted<
  typeof CreateCustomFieldMutationDocument
>("CreateCustomField", CreateCustomFieldMutationDocument);
