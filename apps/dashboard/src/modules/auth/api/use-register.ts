import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { RegisterMutation } from "@/graphql/mutations/register";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type RegisterInput = VariablesOf<typeof RegisterMutation>["input"];

/** Wraps the `Register` mutation and refetches AppBootstrap network-only on success so the cache reflects the newly authenticated viewer before navigation. */
export const useRegister = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(RegisterMutation);

  const register = useCallback(
    async (input: RegisterInput) => {
      const payload = await executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.register),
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
    register,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.register,
  };
};
