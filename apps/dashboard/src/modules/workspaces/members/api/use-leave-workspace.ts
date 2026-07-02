import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { LeaveWorkspaceMutation } from "@/graphql/mutations/leave-workspace";
import { refetchAppBootstrap } from "@/graphql/queries/app-bootstrap";
import { extractAppError } from "@/lib/app-error";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { getLeaveWorkspaceNavigationTarget } from "@/modules/workspaces/members/lib/leave-workspace";

/** Leaves the active workspace and refetches bootstrap before navigation. */
export const useLeaveWorkspace = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(LeaveWorkspaceMutation);

  const leaveWorkspace = useCallback(
    async (workspaceId: string) => {
      const payload = await executeMutation({ workspaceId }).then(
        unwrapMutationPayload((data) => data?.leaveWorkspace),
      );
      const bootstrap = await refetchAppBootstrap(client);
      const appError = extractAppError(bootstrap.error);
      if (appError) throw appError;
      return {
        payload,
        navigationTarget: getLeaveWorkspaceNavigationTarget(
          bootstrap.data?.myWorkspaces ?? [],
        ),
      };
    },
    [client, executeMutation],
  );

  return {
    leaveWorkspace,
    fetching: result.fetching,
    error: result.error,
  };
};
