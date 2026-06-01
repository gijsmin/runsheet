import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { CreateWorkspaceMutation } from "@/graphql/mutations/create-workspace";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type CreateWorkspaceInput = VariablesOf<
  typeof CreateWorkspaceMutation
>["input"];

/** Creates a workspace and refreshes bootstrap state on success. */
export const useCreateWorkspace = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(CreateWorkspaceMutation);

  const createWorkspace = useCallback(
    async (input: CreateWorkspaceInput) => {
      const payload = await executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.createWorkspace),
      );
      if (payload) {
        await client
          .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
          .toPromise();
      }
      return payload;
    },
    [client, executeMutation],
  );

  return {
    createWorkspace,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.createWorkspace,
  };
};
