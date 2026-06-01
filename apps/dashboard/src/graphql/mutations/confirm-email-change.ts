import { graphql } from "@/lib/graphql";

/**
 * Confirm projects only `{ id, email }` on the returned user. The server has
 * revoked all sessions and cleared auth cookies on success, so writing a full
 * viewer payload back into graphcache would be misleading — the next query
 * will land as UNAUTHENTICATED. The dashboard navigates to `/login` after
 * success regardless.
 */
export const ConfirmEmailChangeMutation = graphql(
  `mutation ConfirmEmailChange($token: String!) {
    confirmEmailChange(token: $token) {
      user {
        id
        email
      }
    }
  }`,
);
