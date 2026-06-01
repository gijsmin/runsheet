import { useCallback } from "react";
import { useMutation } from "urql";
import { CancelEmailChangeMutation } from "@/graphql/mutations/cancel-email-change";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { useViewer } from "@/modules/account/api/use-viewer";

/** Wraps the authenticated `cancelEmailChange` mutation and refreshes the
 * viewer so `me.pendingEmailChange` clears in the UI. */
export const useCancelEmailChange = () => {
  const { refetch } = useViewer();
  const [result, executeMutation] = useMutation(CancelEmailChangeMutation);
  const cancelEmailChange = useCallback(async () => {
    const payload = await executeMutation({}).then(
      unwrapMutationPayload((data) => data?.cancelEmailChange),
    );
    refetch({ requestPolicy: "network-only" });
    return payload;
  }, [executeMutation, refetch]);
  return {
    cancelEmailChange,
    fetching: result.fetching,
    error: result.error,
  };
};
