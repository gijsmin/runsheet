import { useCallback } from "react";
import { useMutation } from "urql";
import { RequestEmailChangeMutation } from "@/graphql/mutations/request-email-change";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { useViewer } from "@/modules/account/api/use-viewer";

/** Wraps the authenticated `requestEmailChange` mutation and refreshes the
 * viewer cache so `me.pendingEmailChange` reflects the new pending row. */
export const useRequestEmailChange = () => {
  const { refetch } = useViewer();
  const [result, executeMutation] = useMutation(RequestEmailChangeMutation);
  const requestEmailChange = useCallback(
    async (newEmail: string) => {
      const payload = await executeMutation({ newEmail }).then(
        unwrapMutationPayload((data) => data?.requestEmailChange),
      );
      refetch({ requestPolicy: "network-only" });
      return payload;
    },
    [executeMutation, refetch],
  );
  return {
    requestEmailChange,
    fetching: result.fetching,
    error: result.error,
  };
};
