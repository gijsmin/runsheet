import { useMemo } from "react";
import { RoleAssignedEventMembershipsQuery } from "@/graphql/queries/role-assigned-event-memberships";
import type { ResultOf } from "@/lib/graphql";
import { useCursorConnection } from "@/lib/use-cursor-connection";

type AssignedEventMembershipsResult = ResultOf<
  typeof RoleAssignedEventMembershipsQuery
>;
type AssignedEventMembershipsConnection = NonNullable<
  AssignedEventMembershipsResult["role"]
>["assignedEventMemberships"];
export type RoleAssignedEventMembershipEdge =
  AssignedEventMembershipsConnection["edges"][number];

/** Cursor-loads event memberships assigned to an event-scope role. */
export const useRoleAssignedEventMemberships = (
  workspaceId: string | null,
  roleId: string | null,
  pageSize = 25,
) => {
  const variables = useMemo(
    () => (workspaceId && roleId ? { workspaceId, roleId } : null),
    [roleId, workspaceId],
  );
  return useCursorConnection<
    RoleAssignedEventMembershipEdge,
    AssignedEventMembershipsResult,
    { workspaceId: string; roleId: string }
  >({
    query: RoleAssignedEventMembershipsQuery,
    variables,
    pageSize,
    selectConnection: (data) => data?.role?.assignedEventMemberships ?? null,
  });
};
