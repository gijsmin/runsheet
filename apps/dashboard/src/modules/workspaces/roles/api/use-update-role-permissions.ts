import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateRolePermissionsMutation } from "@/graphql/mutations/update-role-permissions";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Replaces a custom role permission set with the full desired final set. */
export const useUpdateRolePermissions = () => {
  const [result, executeMutation] = useMutation(UpdateRolePermissionsMutation);

  const updateRolePermissions = useCallback(
    (roleId: string, permissionKeys: readonly string[]) =>
      executeMutation({ roleId, permissionKeys: [...permissionKeys] }).then(
        unwrapMutationPayload((data) => data?.updateRolePermissions),
      ),
    [executeMutation],
  );

  return {
    updateRolePermissions,
    fetching: result.fetching,
    error: result.error,
    role: result.data?.updateRolePermissions,
  };
};
