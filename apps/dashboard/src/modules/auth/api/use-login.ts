import { useCallback } from "react";
import { useClient, useMutation } from "urql";
import { LoginMutation } from "@/graphql/mutations/login";
import { refetchAppBootstrap } from "@/graphql/queries/app-bootstrap";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";
import { AUTH_SESSION_RESTORED_EVENT } from "@/modules/auth/lib/auth-session-events";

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
        await refetchAppBootstrap(client);
        window.dispatchEvent(new Event(AUTH_SESSION_RESTORED_EVENT));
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
