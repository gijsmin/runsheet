import { useQuery } from "urql";
import { RoleOptionsQuery } from "@/graphql/queries/role-options";

/** Loads active roles of one scope for access controls. */
export const useRoleOptions = (
  workspaceId: string | null,
  scope: "EVENT" | "WORKSPACE",
) => {
  const [result, reexecuteQuery] = useQuery({
    query: RoleOptionsQuery,
    variables: { workspaceId: workspaceId ?? "", scope },
    pause: !workspaceId,
  });

  return {
    roles: (result.data?.roles ?? []).filter((role) => !role.isDeleted),
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
