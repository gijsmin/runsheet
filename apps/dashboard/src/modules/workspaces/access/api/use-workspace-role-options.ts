import { useQuery } from "urql";
import { WorkspaceRoleOptionsQuery } from "@/graphql/queries/workspace-role-options";

/** Loads active workspace roles for invite and member role controls. */
export const useWorkspaceRoleOptions = (workspaceId: string | null) => {
  const [result, reexecuteQuery] = useQuery({
    query: WorkspaceRoleOptionsQuery,
    variables: { workspaceId: workspaceId ?? "" },
    pause: !workspaceId,
  });

  return {
    roles: (result.data?.roles ?? []).filter((role) => !role.isDeleted),
    fetching: result.fetching,
    error: result.error,
    refetch: () => reexecuteQuery({ requestPolicy: "network-only" }),
  };
};
