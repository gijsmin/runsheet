import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { VerifyEmailMutation } from "@/graphql/mutations/verify-email";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Wraps public verifyEmail and refreshes bootstrap only when the API returns the signed-in user. */
export const useVerifyEmailLanding = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(VerifyEmailMutation);
  const verifyEmail = useCallback(
    async (token: string) => {
      const payload = await executeMutation({ token }).then(
        unwrapMutationPayload((data) => data?.verifyEmail),
      );
      if (payload?.user) {
        await client
          .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
          .toPromise();
      }
      return payload;
    },
    [client, executeMutation],
  );
  return {
    verifyEmail,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.verifyEmail,
  };
};
