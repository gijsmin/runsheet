export const isCallerOwner = (
  callerRoleKey: string | null | undefined,
): boolean => callerRoleKey === "owner";

/**
 * Returns the workspace-scope roles the caller is allowed to assign. Non-Owner
 * callers cannot assign the Owner system role; the backend re-enforces this
 * via Owner-target protection. Frontend filtering is a convenience that keeps
 * the dropdown clean and prevents an avoidable rejection round-trip.
 */
export const getAssignableWorkspaceRoles = <
  TRole extends { key?: string | null },
>(
  roles: readonly TRole[],
  callerRoleKey: string | null | undefined,
): TRole[] =>
  isCallerOwner(callerRoleKey)
    ? [...roles]
    : roles.filter((role) => role.key !== "owner");
