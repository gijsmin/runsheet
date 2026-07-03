import { graphql } from "@/lib/graphql";

const RequestEmailVerificationMutationDocument = graphql(
  `mutation RequestEmailVerification {
    requestEmailVerification {
      success
    }
  }`,
);

export const RequestEmailVerificationMutation = graphql.persisted<
  typeof RequestEmailVerificationMutationDocument
>("RequestEmailVerification", RequestEmailVerificationMutationDocument);
