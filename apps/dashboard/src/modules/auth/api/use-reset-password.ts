import { useCallback } from "react";
import { useMutation } from "urql";
import { ResetPasswordMutation } from "@/graphql/mutations/reset-password";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type ResetPasswordInput = VariablesOf<typeof ResetPasswordMutation>["input"];

/** Wraps the resetPassword mutation without starting a client session. */
export const useResetPassword = () => {
  const [result, executeMutation] = useMutation(ResetPasswordMutation);
  const resetPassword = useCallback(
    (input: ResetPasswordInput) =>
      executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.resetPassword),
      ),
    [executeMutation],
  );
  return {
    resetPassword,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.resetPassword,
  };
};
