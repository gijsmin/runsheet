import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { AcceptWorkspaceInvitationMutation } from "@/graphql/mutations/accept-workspace-invitation";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Accepts a workspace invitation and refreshes bootstrap state on success. */
export const useAcceptInvitation = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(
    AcceptWorkspaceInvitationMutation,
  );

  const accept = useCallback(
    async (token: string) => {
      const payload = await executeMutation({ input: { token } }).then(
        unwrapMutationPayload((data) => data?.acceptWorkspaceInvitation),
      );
      if (payload) {
        await client
          .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
          .toPromise();
      }
      return payload;
    },
    [client, executeMutation],
  );

  return {
    accept,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.acceptWorkspaceInvitation,
  };
};
