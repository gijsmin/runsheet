/**
 * Preselects the least-privilege assignable role (Viewer) when present, else the
 * first visible role, so a hurried invite can't default to Owner. Returns "" when
 * no roles are visible.
 */
export const pickDefaultInviteRoleId = <
  T extends { id: string; key?: string | null },
>(
  visibleRoles: readonly T[],
): string =>
  (visibleRoles.find((role) => role.key === "viewer") ?? visibleRoles[0])?.id ??
  "";
