import { PendingEmailChangeFieldsFragment } from "@/graphql/fragments/pending-email-change";
import { graphql } from "@/lib/graphql";

const RequestEmailChangeMutationDocument = graphql(
  `mutation RequestEmailChange($newEmail: String!) {
    requestEmailChange(newEmail: $newEmail) {
      request {
        ...PendingEmailChangeFields
      }
    }
  }`,
  [PendingEmailChangeFieldsFragment],
);

export const RequestEmailChangeMutation = graphql.persisted<
  typeof RequestEmailChangeMutationDocument
>("RequestEmailChange", RequestEmailChangeMutationDocument);
