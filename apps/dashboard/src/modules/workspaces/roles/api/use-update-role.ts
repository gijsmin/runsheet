import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateRoleMutation } from "@/graphql/mutations/update-role";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type UpdateRoleInput = VariablesOf<typeof UpdateRoleMutation>["input"];

/** Updates a custom role overview through the existing updateRole mutation. */
export const useUpdateRole = () => {
  const [result, executeMutation] = useMutation(UpdateRoleMutation);

  const updateRole = useCallback(
    (roleId: string, input: UpdateRoleInput) =>
      executeMutation({ roleId, input }).then(
        unwrapMutationPayload((data) => data?.updateRole),
      ),
    [executeMutation],
  );

  return {
    updateRole,
    fetching: result.fetching,
    error: result.error,
    role: result.data?.updateRole,
  };
};
