import { useCallback } from "react";
import { useMutation } from "urql";
import { StartWorkspaceCheckoutMutation } from "@/graphql/mutations/start-workspace-checkout";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type StartCheckoutInput = Omit<
  VariablesOf<typeof StartWorkspaceCheckoutMutation>,
  "workspaceId"
>;

export const useStartWorkspaceCheckout = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(StartWorkspaceCheckoutMutation);

  const mutate = useCallback(
    (input: StartCheckoutInput) =>
      executeMutation({ workspaceId, ...input }).then(
        unwrapMutationPayload((data) => data?.startWorkspaceCheckout),
      ),
    [executeMutation, workspaceId],
  );

  return {
    error: result.error,
    fetching: result.fetching,
    mutate,
  };
};
