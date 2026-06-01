import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { RevokeSessionMutation } from "@/graphql/mutations/revoke-session";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { refetchMyActiveSessions } from "@/modules/account/api/session-mutation-refetch";

/** Revokes one active session and refreshes the session list from the network. */
export const useRevokeSession = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(RevokeSessionMutation);

  const revokeSession = useCallback(
    async (sessionId: string) => {
      const payload = await executeMutation({ sessionId }).then(
        unwrapMutationPayload((data) => data?.revokeSession),
      );
      await refetchMyActiveSessions(client);
      return payload;
    },
    [client, executeMutation],
  );

  return {
    revokeSession,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.revokeSession,
  };
};
