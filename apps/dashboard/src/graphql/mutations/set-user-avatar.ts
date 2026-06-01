import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

export const SetUserAvatarMutation = graphql(
  `
    mutation SetUserAvatar($fileId: ID) {
      setUserAvatar(fileId: $fileId) {
        ...UserFields
      }
    }
  `,
  [UserFieldsFragment],
);
