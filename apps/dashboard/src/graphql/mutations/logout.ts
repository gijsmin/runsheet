import { graphql } from "@/lib/graphql";

const LogoutMutationDocument = graphql(
  `mutation Logout {
    logout {
      success
    }
  }`,
);

export const LogoutMutation = graphql.persisted<typeof LogoutMutationDocument>(
  "Logout",
  LogoutMutationDocument,
);
