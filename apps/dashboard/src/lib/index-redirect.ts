// Pure decision helper for the `/` redirect. Kept outside `src/routes/` so the
// TanStack Router file-based plugin does not pick it up as a route module.
//
// `next` must already be passed through `safeNextPath` by the caller — this
// helper never re-validates and never rejects values.

export type IndexRedirectTarget =
  | { kind: "login"; next: string | null }
  | { kind: "workspaces-new" }
  | { kind: "workspace-events"; workspaceSlug: string }
  | { kind: "workspaces" };

type MembershipShape = {
  workspace: { slug: string; deactivatedAt?: string | null | undefined };
};

export type GetIndexRedirectInput = {
  isAuthenticated: boolean;
  memberships: ReadonlyArray<MembershipShape>;
  lastWorkspaceSlug: string | null;
  next: string | null;
};

/**
 * Computes the destination for the `/` index route based on auth state and
 * workspace memberships. Implements the spec §Routing decision tree.
 */
export const getIndexRedirectTarget = (
  input: GetIndexRedirectInput,
): IndexRedirectTarget => {
  if (!input.isAuthenticated) {
    return { kind: "login", next: input.next };
  }

  const activeMemberships = input.memberships.filter(
    (membership) => !membership.workspace.deactivatedAt,
  );

  if (activeMemberships.length === 0) {
    if (input.memberships.length > 0) return { kind: "workspaces" };
    return { kind: "workspaces-new" };
  }

  if (activeMemberships.length === 1) {
    const only = activeMemberships[0];
    if (only) {
      return { kind: "workspace-events", workspaceSlug: only.workspace.slug };
    }
  }

  const last = input.lastWorkspaceSlug;
  if (
    last !== null &&
    activeMemberships.some((m) => m.workspace.slug === last)
  ) {
    return { kind: "workspace-events", workspaceSlug: last };
  }

  return { kind: "workspaces" };
};
