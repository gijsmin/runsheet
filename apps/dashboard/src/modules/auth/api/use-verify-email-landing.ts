import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { VerifyEmailMutation } from "@/graphql/mutations/verify-email";
import { refetchAppBootstrap } from "@/graphql/queries/app-bootstrap";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { AUTH_SESSION_RESTORED_EVENT } from "@/modules/auth/lib/auth-session-events";

/** Wraps public verifyEmail and refreshes bootstrap only when the API returns the signed-in user. */
export const useVerifyEmailLanding = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(VerifyEmailMutation);
  const verifyEmail = useCallback(
    async (token: string) => {
      const payload = await executeMutation({ token }).then(
        unwrapMutationPayload((data) => data?.verifyEmail),
      );
      if (payload?.user) {
        await refetchAppBootstrap(client);
        window.dispatchEvent(new Event(AUTH_SESSION_RESTORED_EVENT));
      }
      return payload;
    },
    [client, executeMutation],
  );
  return {
    verifyEmail,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.verifyEmail,
  };
};
