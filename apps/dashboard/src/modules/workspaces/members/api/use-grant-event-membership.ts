import { useCallback } from "react";
import { useMutation } from "urql";
import { GrantEventMembershipMutation } from "@/graphql/mutations/grant-event-membership";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type GrantEventMembershipInput = VariablesOf<
  typeof GrantEventMembershipMutation
>["input"];

/** Grants an event membership through the existing 0001 mutation. */
export const useGrantEventMembership = () => {
  const [result, executeMutation] = useMutation(GrantEventMembershipMutation);

  const grantEventMembership = useCallback(
    (input: GrantEventMembershipInput) =>
      executeMutation({ input }).then(
        unwrapMutationPayload((data) => data?.grantEventMembership),
      ),
    [executeMutation],
  );

  return {
    grantEventMembership,
    fetching: result.fetching,
    error: result.error,
  };
};
