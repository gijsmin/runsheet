import { useCallback } from "react";
import { useMutation } from "urql";
import { OpenWorkspaceBillingPortalMutation } from "@/graphql/mutations/open-workspace-billing-portal";
import { unwrapMutationPayload } from "@/lib/graphql-result";

export const useOpenWorkspaceBillingPortal = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(
    OpenWorkspaceBillingPortalMutation,
  );

  const mutate = useCallback(
    () =>
      executeMutation({ workspaceId }).then(
        unwrapMutationPayload((data) => data?.openWorkspaceBillingPortal),
      ),
    [executeMutation, workspaceId],
  );

  return {
    error: result.error,
    fetching: result.fetching,
    mutate,
  };
};
