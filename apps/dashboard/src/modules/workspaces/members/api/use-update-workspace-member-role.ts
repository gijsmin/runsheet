import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateWorkspaceMemberRoleMutation } from "@/graphql/mutations/update-workspace-member-role";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Updates a workspace member role through the existing 0001 mutation. */
export const useUpdateWorkspaceMemberRole = () => {
  const [result, executeMutation] = useMutation(
    UpdateWorkspaceMemberRoleMutation,
  );

  const updateWorkspaceMemberRole = useCallback(
    (memberId: string, roleId: string) =>
      executeMutation({ memberId, roleId }).then(
        unwrapMutationPayload((data) => data?.updateWorkspaceMemberRole),
      ),
    [executeMutation],
  );

  return {
    updateWorkspaceMemberRole,
    fetching: result.fetching,
    error: result.error,
  };
};
