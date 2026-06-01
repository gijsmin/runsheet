import { graphql } from "@/lib/graphql";

export const LogoutMutation = graphql(
  `mutation Logout {
    logout {
      success
    }
  }`,
);
