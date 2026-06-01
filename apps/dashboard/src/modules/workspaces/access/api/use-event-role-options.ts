import { useQuery } from "urql";
import { EventRoleOptionsQuery } from "@/graphql/queries/event-role-options";

/** Loads active event roles for per-event access controls. */
export const useEventRoleOptions = (workspaceId: string | null) => {
  const [result, reexecuteQuery] = useQuery({
    query: EventRoleOptionsQuery,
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
