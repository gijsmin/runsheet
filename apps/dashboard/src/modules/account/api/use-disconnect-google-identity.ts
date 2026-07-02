import { useCallback } from "react";
import { useMutation } from "urql";
import { DisconnectGoogleIdentityMutation } from "@/graphql/mutations/disconnect-google-identity";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { useAppBootstrap } from "@/modules/auth/api/use-app-bootstrap";

export const useDisconnectGoogleIdentity = () => {
  const { refetch } = useAppBootstrap();
  const [result, executeMutation] = useMutation(
    DisconnectGoogleIdentityMutation,
  );
  const disconnectGoogleIdentity = useCallback(async () => {
    const user = await executeMutation({}).then(
      unwrapMutationPayload((data) => data?.disconnectGoogleIdentity),
    );
    refetch({ requestPolicy: "network-only" });
    return user;
  }, [executeMutation, refetch]);
  return {
    disconnectGoogleIdentity,
    fetching: result.fetching,
    error: result.error,
  };
};
