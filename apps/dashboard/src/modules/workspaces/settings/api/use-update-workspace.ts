import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateWorkspaceMutation } from "@/graphql/mutations/update-workspace";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type UpdateWorkspaceInput = VariablesOf<
  typeof UpdateWorkspaceMutation
>["input"];

/** Updates the active workspace; callers patch local route/bootstrap state. */
export const useUpdateWorkspace = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(UpdateWorkspaceMutation);

  const mutate = useCallback(
    (input: UpdateWorkspaceInput) =>
      executeMutation({ workspaceId, input }).then(
        unwrapMutationPayload((data) => data?.updateWorkspace),
      ),
    [executeMutation, workspaceId],
  );

  return {
    error: result.error,
    fetching: result.fetching,
    mutate,
    workspace: result.data?.updateWorkspace,
  };
};
