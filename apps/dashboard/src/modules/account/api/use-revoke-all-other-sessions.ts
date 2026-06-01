import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { RevokeAllOtherSessionsMutation } from "@/graphql/mutations/revoke-all-other-sessions";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { refetchMyActiveSessions } from "@/modules/account/api/session-mutation-refetch";

/** Revokes all active sessions except the current browser session. */
export const useRevokeAllOtherSessions = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(RevokeAllOtherSessionsMutation);

  const revokeAllOtherSessions = useCallback(async () => {
    const payload = await executeMutation({}).then(
      unwrapMutationPayload((data) => data?.revokeAllOtherSessions),
    );
    await refetchMyActiveSessions(client);
    return payload;
  }, [client, executeMutation]);

  return {
    revokeAllOtherSessions,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.revokeAllOtherSessions,
  };
};
