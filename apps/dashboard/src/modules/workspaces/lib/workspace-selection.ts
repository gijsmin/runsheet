export type WorkspaceSelectionMembership = {
  id: string;
  workspace: {
    name: string;
    slug: string;
    deactivatedAt?: string | null | undefined;
  };
  role?: {
    key?: string | null | undefined;
  };
};

export const isDeactivatedWorkspaceMembership = (
  membership: WorkspaceSelectionMembership,
): boolean => Boolean(membership.workspace.deactivatedAt);

export const isOwnerWorkspaceMembership = (
  membership: WorkspaceSelectionMembership,
): boolean => membership.role?.key === "owner";

export const splitWorkspaceMemberships = <
  TMembership extends WorkspaceSelectionMembership,
>(
  memberships: readonly TMembership[],
): {
  activeMemberships: TMembership[];
  closedOwnerMemberships: TMembership[];
} => {
  const activeMemberships: TMembership[] = [];
  const closedOwnerMemberships: TMembership[] = [];

  for (const membership of memberships) {
    if (!isDeactivatedWorkspaceMembership(membership)) {
      activeMemberships.push(membership);
      continue;
    }
    if (isOwnerWorkspaceMembership(membership)) {
      closedOwnerMemberships.push(membership);
    }
  }

  return {
    activeMemberships: sortWorkspaceMemberships(activeMemberships),
    closedOwnerMemberships: sortWorkspaceMemberships(closedOwnerMemberships),
  };
};

/** Returns memberships sorted by stable workspace display order. */
export const sortWorkspaceMemberships = <
  TMembership extends WorkspaceSelectionMembership,
>(
  memberships: readonly TMembership[],
): TMembership[] =>
  [...memberships].sort((a, b) => {
    const byName = a.workspace.name.localeCompare(b.workspace.name, undefined, {
      sensitivity: "base",
    });
    if (byName !== 0) return byName;

    const bySlug = a.workspace.slug.localeCompare(b.workspace.slug);
    if (bySlug !== 0) return bySlug;

    return a.id.localeCompare(b.id);
  });

/** Picks the initial workspace slug from stored preference or sorted memberships. */
export const getDefaultWorkspaceSlug = ({
  memberships,
  lastWorkspaceSlug,
}: {
  memberships: readonly WorkspaceSelectionMembership[];
  lastWorkspaceSlug: string | null;
}): string | null => {
  const { activeMemberships } = splitWorkspaceMemberships(memberships);
  if (
    lastWorkspaceSlug !== null &&
    activeMemberships.some(
      (membership) => membership.workspace.slug === lastWorkspaceSlug,
    )
  ) {
    return lastWorkspaceSlug;
  }

  return activeMemberships[0]?.workspace.slug ?? null;
};
