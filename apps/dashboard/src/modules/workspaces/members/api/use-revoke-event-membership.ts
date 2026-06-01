import { useCallback } from "react";
import { useMutation } from "urql";
import { RevokeEventMembershipMutation } from "@/graphql/mutations/revoke-event-membership";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Revokes an event membership through the existing 0001 mutation. */
export const useRevokeEventMembership = () => {
  const [result, executeMutation] = useMutation(RevokeEventMembershipMutation);

  const revokeEventMembership = useCallback(
    (eventMembershipId: string) =>
      executeMutation({ eventMembershipId }).then(
        unwrapMutationPayload((data) => data?.revokeEventMembership),
      ),
    [executeMutation],
  );

  return {
    revokeEventMembership,
    fetching: result.fetching,
    error: result.error,
  };
};
