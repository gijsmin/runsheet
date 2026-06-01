import { useCallback } from "react";
import { useMutation } from "urql";
import { ReactivateWorkspaceSubscriptionMutation } from "@/graphql/mutations/reactivate-workspace-subscription";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export const useReactivateWorkspaceSubscription = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(
    ReactivateWorkspaceSubscriptionMutation,
  );

  const mutate = useCallback(
    () =>
      executeMutation({ workspaceId }).then(
        unwrapMutationPayload((data) => data?.reactivateWorkspaceSubscription),
      ),
    [executeMutation, workspaceId],
  );

  return {
    error: result.error,
    fetching: result.fetching,
    mutate,
    billing: result.data?.reactivateWorkspaceSubscription,
  };
};
