import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

const DisconnectGoogleIdentityMutationDocument = graphql(
  `mutation DisconnectGoogleIdentity {
    disconnectGoogleIdentity {
      ...UserFields
    }
  }`,
  [UserFieldsFragment],
);

export const DisconnectGoogleIdentityMutation = graphql.persisted<
  typeof DisconnectGoogleIdentityMutationDocument
>("DisconnectGoogleIdentity", DisconnectGoogleIdentityMutationDocument);
