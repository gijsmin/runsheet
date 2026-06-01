import { useCallback } from "react";
import { useMutation } from "urql";
import { InviteWorkspaceMemberMutation } from "@/graphql/mutations/invite-workspace-member";
import type { VariablesOf } from "@/lib/graphql";
import { unwrapMutationPayload } from "@/lib/graphql-result";

type InviteWorkspaceMemberInput = VariablesOf<
  typeof InviteWorkspaceMemberMutation
>["input"];

/** Sends or resends a workspace invitation through the existing invite mutation. */
export const useInviteWorkspaceMember = (workspaceId: string) => {
  const [result, executeMutation] = useMutation(InviteWorkspaceMemberMutation);

  const inviteWorkspaceMember = useCallback(
    (input: InviteWorkspaceMemberInput) =>
      executeMutation({ workspaceId, input }).then(
        unwrapMutationPayload((data) => data?.inviteWorkspaceMember),
      ),
    [executeMutation, workspaceId],
  );

  return {
    inviteWorkspaceMember,
    fetching: result.fetching,
    error: result.error,
    payload: result.data?.inviteWorkspaceMember,
  };
};
