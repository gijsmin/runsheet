import { useCallback } from "react";
import { useMutation } from "urql";
import { CancelWorkspaceSubscriptionMutation } from "@/graphql/mutations/cancel-workspace-subscription";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export const useCancelWorkspaceSubscription = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(
    CancelWorkspaceSubscriptionMutation,
  );

  const mutate = useCallback(
    () =>
      executeMutation({ workspaceId }).then(
        unwrapMutationPayload((data) => data?.cancelWorkspaceSubscription),
      ),
    [executeMutation, workspaceId],
  );

  return {
    error: result.error,
    fetching: result.fetching,
    mutate,
    billing: result.data?.cancelWorkspaceSubscription,
  };
};
