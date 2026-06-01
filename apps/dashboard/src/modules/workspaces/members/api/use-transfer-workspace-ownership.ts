import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { TransferWorkspaceOwnershipMutation } from "@/graphql/mutations/transfer-workspace-ownership";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import { extractAppError } from "@/lib/app-error";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type TransferWorkspaceOwnershipVariables = VariablesOf<
  typeof TransferWorkspaceOwnershipMutation
>;

/** Transfers ownership and refreshes bootstrap so caller permissions update. */
export const useTransferWorkspaceOwnership = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(
    TransferWorkspaceOwnershipMutation,
  );

  const transferWorkspaceOwnership = useCallback(
    async (input: TransferWorkspaceOwnershipVariables) => {
      const payload = await executeMutation(input).then(
        unwrapMutationPayload((data) => data?.transferWorkspaceOwnership),
      );
      if (payload) {
        const bootstrap = await client
          .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
          .toPromise();
        const appError = extractAppError(bootstrap.error);
        if (appError) throw appError;
      }
      return payload;
    },
    [client, executeMutation],
  );

  return {
    transferWorkspaceOwnership,
    fetching: result.fetching,
    error: result.error,
  };
};
