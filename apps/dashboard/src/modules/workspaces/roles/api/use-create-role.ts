import { useCallback } from "react";
import { useMutation } from "urql";
import { CreateRoleMutation } from "@/graphql/mutations/create-role";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type CreateRoleInput = VariablesOf<typeof CreateRoleMutation>["input"];

/** Creates a custom role through the existing createRole mutation. */
export const useCreateRole = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(CreateRoleMutation);

  const createRole = useCallback(
    (input: CreateRoleInput) =>
      executeMutation({ workspaceId, input }).then(
        unwrapMutationPayload((data) => data?.createRole),
      ),
    [executeMutation, workspaceId],
  );

  return {
    createRole,
    fetching: result.fetching,
    error: result.error,
    role: result.data?.createRole,
  };
};
