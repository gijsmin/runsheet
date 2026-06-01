import { useCallback } from "react";
import { useMutation } from "urql";
import { CancelEmailChangeByTokenMutation } from "@/graphql/mutations/cancel-email-change-by-token";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Public mutation hook for the anonymous cancel-via-old-email-link flow.
 * Returns the `SuccessResponse` payload (the caller does not have a viewer
 * cache to invalidate; the cancel only sets `cancelled_at` server-side).
 */
export const useCancelEmailChangeByToken = () => {
  const [result, executeMutation] = useMutation(
    CancelEmailChangeByTokenMutation,
  );
  const cancelEmailChangeByToken = useCallback(
    (token: string) =>
      executeMutation({ token }).then(
        unwrapMutationPayload((data) => data?.cancelEmailChangeByToken),
      ),
    [executeMutation],
  );
  return {
    cancelEmailChangeByToken,
    fetching: result.fetching,
    error: result.error,
  };
};
