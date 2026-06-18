import { graphql } from "@/lib/graphql";

export const RequestEmailVerificationMutation = graphql(
  `mutation RequestEmailVerification {
    requestEmailVerification {
      success
    }
  }`,
);
