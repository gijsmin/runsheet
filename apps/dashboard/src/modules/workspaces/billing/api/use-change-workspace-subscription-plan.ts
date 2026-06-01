import { useCallback } from "react";
import { useMutation } from "urql";
import { ChangeWorkspaceSubscriptionPlanMutation } from "@/graphql/mutations/change-workspace-subscription-plan";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type ChangePlanInput = Omit<
  VariablesOf<typeof ChangeWorkspaceSubscriptionPlanMutation>,
  "workspaceId"
>;

export const useChangeWorkspaceSubscriptionPlan = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(
    ChangeWorkspaceSubscriptionPlanMutation,
  );

  const mutate = useCallback(
    (input: ChangePlanInput) =>
      executeMutation({ workspaceId, ...input }).then(
        unwrapMutationPayload((data) => data?.changeWorkspaceSubscriptionPlan),
      ),
    [executeMutation, workspaceId],
  );

  return {
    error: result.error,
    fetching: result.fetching,
    mutate,
    billing: result.data?.changeWorkspaceSubscriptionPlan,
  };
};
