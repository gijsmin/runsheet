import { useCallback } from "react";
import { useMutation } from "urql";
import { RemoveWorkspaceMemberMutation } from "@/graphql/mutations/remove-workspace-member";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Removes an active workspace member through the existing 0001 mutation. */
export const useRemoveWorkspaceMember = () => {
  const [result, executeMutation] = useMutation(RemoveWorkspaceMemberMutation);

  const removeWorkspaceMember = useCallback(
    (memberId: string) =>
      executeMutation({ memberId }).then(
        unwrapMutationPayload((data) => data?.removeWorkspaceMember),
      ),
    [executeMutation],
  );

  return {
    removeWorkspaceMember,
    fetching: result.fetching,
    error: result.error,
  };
};
