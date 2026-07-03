import { graphql } from "@/lib/graphql";

/**
 * Projects only `{ id, email }`: the server revokes all sessions and clears
 * auth cookies on success, so writing a full viewer payload into graphcache
 * would be misleading. The dashboard navigates to `/login` afterwards.
 */
const ConfirmEmailChangeMutationDocument = graphql(
  `mutation ConfirmEmailChange($token: String!) {
    confirmEmailChange(token: $token) {
      user {
        id
        email
      }
    }
  }`,
);

export const ConfirmEmailChangeMutation = graphql.persisted<
  typeof ConfirmEmailChangeMutationDocument
>("ConfirmEmailChange", ConfirmEmailChangeMutationDocument);
