import { useCallback } from "react";
import { useMutation } from "urql";
import { LogoutMutation } from "@/graphql/mutations/logout";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { AUTH_SESSION_LOST_EVENT } from "@/modules/auth/lib/auth-session-events";

/** Wraps the `Logout` mutation and notifies the app shell so route guards redirect protected routes to /login. */
export const useLogout = () => {
  const [result, executeMutation] = useMutation(LogoutMutation);

  const logout = useCallback(async () => {
    await executeMutation({})
      .then(unwrapMutationPayload((data) => data?.logout))
      .catch(() => null);

    window.dispatchEvent(new Event(AUTH_SESSION_LOST_EVENT));
  }, [executeMutation]);

  return { logout, fetching: result.fetching, data: result.data?.logout };
};
