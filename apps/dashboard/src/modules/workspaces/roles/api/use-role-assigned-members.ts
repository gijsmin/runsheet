import { useMemo } from "react";
import { RoleAssignedMembersQuery } from "@/graphql/queries/role-assigned-members";
import type { ResultOf } from "@/lib/graphql";
import { useCursorConnection } from "@/lib/use-cursor-connection";

type AssignedMembersResult = ResultOf<typeof RoleAssignedMembersQuery>;
type AssignedMembersConnection = NonNullable<
  AssignedMembersResult["role"]
>["assignedMembers"];
export type RoleAssignedMemberEdge = AssignedMembersConnection["edges"][number];

/** Cursor-loads active workspace members assigned to a workspace-scope role. */
export const useRoleAssignedMembers = (
  workspaceId: string | null,
  roleId: string | null,
  pageSize = 25,
) => {
  const variables = useMemo(
    () => (workspaceId && roleId ? { workspaceId, roleId } : null),
    [roleId, workspaceId],
  );
  return useCursorConnection<
    RoleAssignedMemberEdge,
    AssignedMembersResult,
    {
      workspaceId: string;
      roleId: string;
    }
  >({
    query: RoleAssignedMembersQuery,
    variables,
    pageSize,
    selectConnection: (data) => data?.role?.assignedMembers ?? null,
  });
};
