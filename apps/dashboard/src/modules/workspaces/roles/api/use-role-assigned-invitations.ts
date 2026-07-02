import { useMemo } from "react";
import { RoleAssignedInvitationsQuery } from "@/graphql/queries/role-assigned-invitations";
import type { ResultOf } from "@/lib/graphql";
import { useCursorConnection } from "@/lib/use-cursor-connection";

type AssignedInvitationsResult = ResultOf<typeof RoleAssignedInvitationsQuery>;
type AssignedInvitationsConnection = NonNullable<
  AssignedInvitationsResult["role"]
>["assignedInvitations"];
export type RoleAssignedInvitationEdge =
  AssignedInvitationsConnection["edges"][number];

/** Cursor-loads open pending invitations assigned to a workspace-scope role. */
export const useRoleAssignedInvitations = (
  workspaceId: string | null,
  roleId: string | null,
  pageSize = 25,
) => {
  const variables = useMemo(
    () => (workspaceId && roleId ? { workspaceId, roleId } : null),
    [roleId, workspaceId],
  );
  return useCursorConnection<
    RoleAssignedInvitationEdge,
    AssignedInvitationsResult,
    { workspaceId: string; roleId: string }
  >({
    query: RoleAssignedInvitationsQuery,
    variables,
    pageSize,
    selectConnection: (data) => data?.role?.assignedInvitations ?? null,
  });
};
