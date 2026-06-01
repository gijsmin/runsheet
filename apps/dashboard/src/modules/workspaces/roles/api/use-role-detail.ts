import { useQuery } from "urql";
import { RoleQuery } from "@/graphql/queries/role";

/** Loads one visible role, including deleted custom roles when directly linked. */
export const useRoleDetail = (
  workspaceId: string | null,
  roleId: string | null,
) => {
  const [result, reexecuteQuery] = useQuery({
    query: RoleQuery,
    variables: { workspaceId: workspaceId ?? "", roleId: roleId ?? "" },
    pause: !workspaceId || !roleId,
  });

  return {
    role: result.data?.role ?? null,
    roles: result.data?.role ? [result.data.role] : [],
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
