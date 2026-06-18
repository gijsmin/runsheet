import { useCallback } from "react";
import { useMutation } from "urql";
import { RequestEmailVerificationMutation } from "@/graphql/mutations/request-email-verification";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Wraps the authenticated `requestEmailVerification` resend mutation. Throws an AppError on rate-limit/failure. */
export const useRequestEmailVerification = () => {
  const [result, executeMutation] = useMutation(
    RequestEmailVerificationMutation,
  );

  const requestEmailVerification = useCallback(
    () =>
      executeMutation({}).then(
        unwrapMutationPayload((data) => data?.requestEmailVerification),
      ),
    [executeMutation],
  );

  return { requestEmailVerification, fetching: result.fetching };
};
