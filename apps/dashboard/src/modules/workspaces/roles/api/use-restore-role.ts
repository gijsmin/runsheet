import { useCallback } from "react";
import { useMutation } from "urql";
import { RestoreRoleMutation } from "@/graphql/mutations/restore-role";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Restores a soft-deleted custom role through the existing restoreRole mutation. */
export const useRestoreRole = () => {
  const [result, executeMutation] = useMutation(RestoreRoleMutation);

  const restoreRole = useCallback(
    (roleId: string) =>
      executeMutation({ roleId }).then(
        unwrapMutationPayload((data) => data?.restoreRole),
      ),
    [executeMutation],
  );

  return {
    restoreRole,
    fetching: result.fetching,
    error: result.error,
    role: result.data?.restoreRole,
  };
};
