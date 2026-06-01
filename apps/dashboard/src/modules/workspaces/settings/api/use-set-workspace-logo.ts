import { useCallback } from "react";
import { useMutation } from "urql";
import { SetWorkspaceLogoMutation } from "@/graphql/mutations/set-workspace-logo";
import { extractAppError } from "@/lib/app-error";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export const useSetWorkspaceLogo = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(SetWorkspaceLogoMutation);

  const setLogo = useCallback(
    (fileId: string | null) =>
      executeMutation({ workspaceId, fileId }).then(
        unwrapMutationPayload((data) => data?.setWorkspaceLogo),
      ),
    [executeMutation, workspaceId],
  );

  return {
    error: extractAppError(result.error),
    fetching: result.fetching,
    setLogo,
    workspace: result.data?.setWorkspaceLogo,
  };
};
