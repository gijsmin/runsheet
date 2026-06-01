import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { RestoreWorkspaceMutation } from "@/graphql/mutations/restore-workspace";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import { extractAppError } from "@/lib/app-error";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Restores a deactivated workspace and refreshes bootstrap before navigation. */
export const useRestoreWorkspace = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(RestoreWorkspaceMutation);

  const refreshBootstrap = useCallback(async () => {
    const bootstrap = await client
      .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
      .toPromise();
    const appError = extractAppError(bootstrap.error);
    if (appError) throw appError;
  }, [client]);

  const restoreWorkspace = useCallback(
    async (workspaceId: string) => {
      const payload = await executeMutation({ workspaceId }).then(
        unwrapMutationPayload((data) => data?.restoreWorkspace),
      );
      if (payload) {
        await refreshBootstrap();
      }
      return payload;
    },
    [executeMutation, refreshBootstrap],
  );

  return {
    error: result.error,
    fetching: result.fetching,
    refreshBootstrap,
    restoreWorkspace,
    workspace: result.data?.restoreWorkspace?.workspace,
  };
};
