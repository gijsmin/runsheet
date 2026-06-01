import { useQuery } from "urql";
import { WorkspaceBySlugQuery } from "@/graphql/queries/workspace-by-slug";
import { urqlClient } from "@/lib/urql-client";

export const loadWorkspaceBySlug = async (slug: string) => {
  const result = await urqlClient
    .query(WorkspaceBySlugQuery, { slug })
    .toPromise();

  return {
    workspace: result.data?.workspaceBySlug ?? null,
  };
};

export const useWorkspaceBySlug = (
  slug: string,
  opts: { pause?: boolean | undefined } = {},
) =>
  useQuery({
    query: WorkspaceBySlugQuery,
    variables: { slug },
    ...(opts.pause === undefined ? {} : { pause: opts.pause }),
  });
