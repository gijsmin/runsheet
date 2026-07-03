import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

const SetUserAvatarMutationDocument = graphql(
  `
    mutation SetUserAvatar($fileId: ID) {
      setUserAvatar(fileId: $fileId) {
        ...UserFields
      }
    }
  `,
  [UserFieldsFragment],
);

export const SetUserAvatarMutation = graphql.persisted<
  typeof SetUserAvatarMutationDocument
>("SetUserAvatar", SetUserAvatarMutationDocument);
