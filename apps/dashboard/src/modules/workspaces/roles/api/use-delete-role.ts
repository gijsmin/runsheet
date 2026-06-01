import { useCallback } from "react";
import { useMutation } from "urql";
import { DeleteRoleMutation } from "@/graphql/mutations/delete-role";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Soft-deletes a custom role through the existing deleteRole mutation. */
export const useDeleteRole = () => {
  const [result, executeMutation] = useMutation(DeleteRoleMutation);

  const deleteRole = useCallback(
    (roleId: string) =>
      executeMutation({ roleId }).then(
        unwrapMutationPayload((data) => data?.deleteRole),
      ),
    [executeMutation],
  );

  return {
    deleteRole,
    fetching: result.fetching,
    error: result.error,
    role: result.data?.deleteRole,
  };
};
