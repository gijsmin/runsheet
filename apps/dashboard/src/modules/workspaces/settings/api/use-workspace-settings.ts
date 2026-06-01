import { useQuery } from "urql";
import { WorkspaceSettingsQuery } from "@/graphql/queries/workspace-settings";
import { extractAppError } from "@/lib/app-error";
import type { ResultOf } from "@/lib/graphql";

export type WorkspaceSettingsRecord = NonNullable<
  ResultOf<typeof WorkspaceSettingsQuery>["workspaceBySlug"]
>;

type UseWorkspaceSettingsOptions = {
  enabled?: boolean | undefined;
};

/** Loads the active workspace settings record by route slug. */
export const useWorkspaceSettings = (
  slug: string,
  options: UseWorkspaceSettingsOptions = {},
) => {
  const [{ data, error, fetching }, refetch] = useQuery({
    query: WorkspaceSettingsQuery,
    variables: { slug },
    pause: options.enabled === false || slug.length === 0,
  });

  return {
    error: extractAppError(error),
    fetching,
    refetch,
    workspace: data?.workspaceBySlug ?? null,
  };
};
