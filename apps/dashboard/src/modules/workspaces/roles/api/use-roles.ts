import { useMemo } from "react";
import { useQuery } from "urql";
import type { RoleRowFragment } from "@/graphql/fragments/role-row";
import { RolesQuery } from "@/graphql/queries/roles";
import type { FragmentOf } from "@/lib/graphql";

export type WorkspaceRoleRow = FragmentOf<typeof RoleRowFragment>;
export type RoleScopeFilter = "WORKSPACE" | "EVENT";

/** Loads roles for the roles settings surface. */
export const useRoles = (
  workspaceId: string | null,
  options: {
    scope?: RoleScopeFilter | undefined;
    includeDeleted?: boolean | undefined;
  } = {},
) => {
  const [result, reexecuteQuery] = useQuery({
    query: RolesQuery,
    variables: {
      workspaceId: workspaceId ?? "",
      scope: options.scope ?? null,
      includeDeleted: options.includeDeleted ?? false,
    },
    pause: !workspaceId,
  });

  const roles = useMemo(() => result.data?.roles ?? [], [result.data?.roles]);

  return {
    roles,
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
