import { useCallback } from "react";
import { useMutation } from "urql";
import { ChangePasswordMutation } from "@/graphql/mutations/change-password";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type ChangePasswordInput = VariablesOf<typeof ChangePasswordMutation>["input"];

/** Wraps the authenticated changePassword mutation. */
export const useChangePassword = () => {
  const [result, executeMutation] = useMutation(ChangePasswordMutation);
  const changePassword = useCallback(
    (input: ChangePasswordInput) =>
      executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.changePassword),
      ),
    [executeMutation],
  );
  return {
    changePassword,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.changePassword,
  };
};
