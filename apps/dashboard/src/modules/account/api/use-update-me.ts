import { useCallback } from "react";
import { useMutation } from "urql";
import { UpdateMeMutation } from "@/graphql/mutations/update-me";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export type UpdateMeInput = VariablesOf<typeof UpdateMeMutation>["input"];

/**
 * Thin wrapper around `UpdateMeMutation` exposing a typed `mutate` setter.
 * Components import this hook, not the GraphQL document.
 */
export const useUpdateMe = () => {
  const [result, executeMutation] = useMutation(UpdateMeMutation);
  const mutate = useCallback(
    (input: UpdateMeInput) =>
      executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.updateMe),
      ),
    [executeMutation],
  );
  return { error: result.error, fetching: result.fetching, mutate };
};
