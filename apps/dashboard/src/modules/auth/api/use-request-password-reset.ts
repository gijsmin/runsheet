import { useCallback } from "react";
import { useMutation } from "urql";
import { RequestPasswordResetMutation } from "@/graphql/mutations/request-password-reset";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type RequestPasswordResetInput = VariablesOf<
  typeof RequestPasswordResetMutation
>["input"];

/** Wraps the enumeration-safe requestPasswordReset mutation. */
export const useRequestPasswordReset = () => {
  const [result, executeMutation] = useMutation(RequestPasswordResetMutation);
  const requestPasswordReset = useCallback(
    (input: RequestPasswordResetInput) =>
      executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.requestPasswordReset),
      ),
    [executeMutation],
  );
  return {
    requestPasswordReset,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.requestPasswordReset,
  };
};
