import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateWorkspaceMemberMutation } from "@/graphql/mutations/update-workspace-member";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Updates a workspace member's free-text title (null/"" clears it). */
export const useUpdateWorkspaceMember = () => {
  const [result, executeMutation] = useMutation(UpdateWorkspaceMemberMutation);

  const updateWorkspaceMember = useCallback(
    (memberId: string, title: string | null) =>
      executeMutation({ memberId, input: { title } }).then(
        unwrapMutationPayload((data) => data?.updateWorkspaceMember),
      ),
    [executeMutation],
  );

  return {
    updateWorkspaceMember,
    fetching: result.fetching,
    error: result.error,
  };
};
