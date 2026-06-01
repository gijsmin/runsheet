import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { DeactivateWorkspaceMutation } from "@/graphql/mutations/deactivate-workspace";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import { extractAppError } from "@/lib/app-error";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type DeactivateWorkspaceInput = NonNullable<
  VariablesOf<typeof DeactivateWorkspaceMutation>["input"]
>;

/** Deactivates a workspace and refetches bootstrap before the caller navigates away. */
export const useDeactivateWorkspace = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(DeactivateWorkspaceMutation);

  const refreshBootstrap = useCallback(async () => {
    const bootstrap = await client
      .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
      .toPromise();
    const appError = extractAppError(bootstrap.error);
    if (appError) throw appError;
  }, [client]);

  const deactivateWorkspace = useCallback(
    async (workspaceId: string, input?: DeactivateWorkspaceInput) => {
      const variables =
        input === undefined ? { workspaceId } : { workspaceId, input };
      const payload = await executeMutation(variables).then(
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
    error: result.error,
    fetching: result.fetching,
    refreshBootstrap,
    workspace: result.data?.deactivateWorkspace?.workspace,
  };
};
