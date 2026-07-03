import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

const UpdateMeMutationDocument = graphql(
  `
    mutation UpdateMe($input: UpdateMeInput!) {
      updateMe(input: $input) {
        ...UserFields
      }
    }
  `,
  [UserFieldsFragment],
);

export const UpdateMeMutation = graphql.persisted<
  typeof UpdateMeMutationDocument
>("UpdateMe", UpdateMeMutationDocument);
