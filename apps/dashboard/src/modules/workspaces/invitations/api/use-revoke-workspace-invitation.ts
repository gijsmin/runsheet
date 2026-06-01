import { useCallback } from "react";
import { useMutation } from "urql";
import { RevokeWorkspaceInvitationMutation } from "@/graphql/mutations/revoke-workspace-invitation";
import { unwrapMutationPayload } from "@/lib/graphql-result";

/** Revokes a pending workspace invitation using the existing mutation. */
export const useRevokeWorkspaceInvitation = () => {
  const [result, executeMutation] = useMutation(
    RevokeWorkspaceInvitationMutation,
  );

  const revokeWorkspaceInvitation = useCallback(
    (invitationId: string) =>
      executeMutation({ invitationId }).then(
        unwrapMutationPayload((data) => data?.revokeWorkspaceInvitation),
      ),
    [executeMutation],
  );

  return {
    revokeWorkspaceInvitation,
    fetching: result.fetching,
    error: result.error,
  };
};
