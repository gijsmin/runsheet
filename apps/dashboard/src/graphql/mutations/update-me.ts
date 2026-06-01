import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

export const UpdateMeMutation = graphql(
  `
    mutation UpdateMe($input: UpdateMeInput!) {
      updateMe(input: $input) {
        ...UserFields
      }
    }
  `,
  [UserFieldsFragment],
);
