import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { DeactivateWorkspaceMutation } from "@/graphql/mutations/deactivate-workspace";
import { refetchAppBootstrap } from "@/graphql/queries/app-bootstrap";
import { extractAppError } from "@/lib/app-error";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Deactivates a workspace and refetches bootstrap before the caller navigates away. */
export const useDeactivateWorkspace = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(DeactivateWorkspaceMutation);

  const refreshBootstrap = useCallback(async () => {
    const bootstrap = await refetchAppBootstrap(client);
    const appError = extractAppError(bootstrap.error);
    if (appError) throw appError;
  }, [client]);

  const deactivateWorkspace = useCallback(
    async (workspaceId: string) => {
      const payload = await executeMutation({ workspaceId }).then(
        unwrapMutationPayload((data) => data?.deactivateWorkspace),
      );
      if (payload) {
        await refreshBootstrap();
      }
      return payload;
    },
    [executeMutation, refreshBootstrap],
  );

  return {
    deactivateWorkspace,
    fetching: result.fetching,
    refreshBootstrap,
  };
};
