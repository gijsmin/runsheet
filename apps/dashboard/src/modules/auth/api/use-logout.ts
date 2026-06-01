import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { LogoutMutation } from "@/graphql/mutations/logout";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { clearLastWorkspaceSlug } from "@/lib/storage";

/** Wraps the `Logout` mutation and refetches AppBootstrap network-only so the urql cache reflects the unauthenticated viewer. App.tsx's state-change effect then invalidates the router, and route guards redirect protected routes to /login. The mutation is idempotent — errors are swallowed so the user always lands in the unauthenticated state. */
export const useLogout = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(LogoutMutation);

  const logout = useCallback(async () => {
    await executeMutation({})
      .then(unwrapMutationPayload((data) => data?.logout))
      .catch(() => null);

    clearLastWorkspaceSlug();
    await client
      .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
      .toPromise();
  }, [client, executeMutation]);

  return { logout, fetching: result.fetching, data: result.data?.logout };
};
