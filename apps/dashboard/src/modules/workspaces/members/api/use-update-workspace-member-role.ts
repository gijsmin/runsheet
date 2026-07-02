import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateWorkspaceMemberRoleMutation } from "@/graphql/mutations/update-workspace-member-role";
import { unwrapMutationPayload } from "@/lib/graphql-result";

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
