import { createContext, type ReactNode, useContext, useMemo } from "react";
import type { WorkspaceBySlugQuery } from "@/graphql/queries/workspace-by-slug";
import type { ResultOf } from "@/lib/graphql";

export type ActiveWorkspace = NonNullable<
  ResultOf<typeof WorkspaceBySlugQuery>["workspaceBySlug"]
>;

type WorkspaceContextValue = {
  workspace: ActiveWorkspace;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

/**
 * Provides the active workspace resolved by the route boundary. The workspace
 * value is sourced from a live `useQuery` subscription in the boundary route,
 * so mutations that return a `Workspace { id, ... }` propagate here through
 * graphcache automatically — no manual sync callback is required.
 */
export const WorkspaceProvider = ({
  children,
  workspace,
}: {
  children: ReactNode;
  workspace: ActiveWorkspace;
}) => {
  const value = useMemo(() => ({ workspace }), [workspace]);
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
};

/** Returns the active workspace resolved by `/_app/$workspaceSlug`. */
export const useActiveWorkspace = (): ActiveWorkspace => {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useActiveWorkspace must be used within WorkspaceProvider");
  }
  return context.workspace;
};
