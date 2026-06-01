import { useQuery } from "urql";
import { RestorableWorkspaceQuery } from "@/graphql/queries/restorable-workspace";
import { extractAppError } from "@/lib/app-error";

type UseRestorableWorkspaceOptions = {
  enabled?: boolean | undefined;
};

/** Loads the Owner-only restore surface record for a deactivated workspace. */
export const useRestorableWorkspace = (
  workspaceId: string | null,
  options: UseRestorableWorkspaceOptions = {},
) => {
  const [{ data, error, fetching }, refetch] = useQuery({
    query: RestorableWorkspaceQuery,
    variables: { workspaceId: workspaceId ?? "" },
    pause:
      options.enabled === false ||
      workspaceId === null ||
      workspaceId.length === 0,
  });

  return {
    error: extractAppError(error),
    fetching,
    refetch,
    workspace: data?.restorableWorkspace ?? null,
  };
};
