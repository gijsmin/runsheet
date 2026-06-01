import { useCallback } from "react";
import { useMutation } from "urql";
import { ConfirmEmailChangeMutation } from "@/graphql/mutations/confirm-email-change";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/**
 * Public mutation hook for the email-change confirmation landing route.
 * Does NOT refetch bootstrap: the server has just revoked sessions and
 * cleared auth cookies, so the caller is about to navigate to /login.
 */
export const useConfirmEmailChange = () => {
  const [result, executeMutation] = useMutation(ConfirmEmailChangeMutation);
  const confirmEmailChange = useCallback(
    (token: string) =>
      executeMutation({ token }).then(
        unwrapMutationPayload((data) => data?.confirmEmailChange),
      ),
    [executeMutation],
  );
  return {
    confirmEmailChange,
    fetching: result.fetching,
    error: result.error,
  };
};
