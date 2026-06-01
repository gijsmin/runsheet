import {
  isDeactivatedWorkspaceMembership,
  isOwnerWorkspaceMembership,
  type WorkspaceSelectionMembership,
} from "@/modules/workspaces/lib/workspace-selection";

type ClosedRouteMembership = WorkspaceSelectionMembership & {
  workspace: WorkspaceSelectionMembership["workspace"] & { id: string };
};

export type WorkspaceClosedRouteDecision =
  | { kind: "restore-page"; workspaceId: string }
  | { kind: "not-found" };

export const getWorkspaceClosedRouteDecision = (
  memberships: readonly ClosedRouteMembership[],
  workspaceSlug: string,
): WorkspaceClosedRouteDecision => {
  const activeMembership = memberships.find(
    (membership) =>
      membership.workspace.slug === workspaceSlug &&
      !isDeactivatedWorkspaceMembership(membership),
  );
  if (activeMembership) return { kind: "not-found" };

  const closedMembership = memberships.find(
    (membership) =>
      membership.workspace.slug === workspaceSlug &&
      isDeactivatedWorkspaceMembership(membership) &&
      isOwnerWorkspaceMembership(membership),
  );
  if (!closedMembership) return { kind: "not-found" };

  return {
    kind: "restore-page",
    workspaceId: closedMembership.workspace.id,
  };
};
