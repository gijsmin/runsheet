import { PendingEmailChangeFieldsFragment } from "@/graphql/fragments/pending-email-change";
import { graphql } from "@/lib/graphql";

export const RequestEmailChangeMutation = graphql(
  `mutation RequestEmailChange($newEmail: String!) {
    requestEmailChange(newEmail: $newEmail) {
      request {
        ...PendingEmailChangeFields
      }
    }
  }`,
  [PendingEmailChangeFieldsFragment],
);
