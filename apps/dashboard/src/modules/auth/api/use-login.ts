import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { LoginMutation } from "@/graphql/mutations/login";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type LoginInput = VariablesOf<typeof LoginMutation>["input"];

/** Wraps the `Login` mutation and refetches AppBootstrap network-only on success so the cache reflects the newly authenticated viewer before navigation. */
export const useLogin = () => {
  const client = useClient();
  const [result, executeMutation] = useMutation(LoginMutation);

  const login = useCallback(
    async (input: LoginInput) => {
      const payload = await executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.login),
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
    login,
    fetching: result.fetching,
    error: result.error,
    data: result.data?.login,
  };
};
