import { UserFieldsFragment } from "@/graphql/fragments/user";
import { graphql } from "@/lib/graphql";

export const DisconnectGoogleIdentityMutation = graphql(
  `mutation DisconnectGoogleIdentity {
    disconnectGoogleIdentity {
      ...UserFields
    }
  }`,
  [UserFieldsFragment],
);
