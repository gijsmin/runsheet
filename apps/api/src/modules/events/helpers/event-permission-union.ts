/** True if either the workspace-role or the event-membership permission set contains the key. */
export const hasEventPermission = (
  workspacePermissions: ReadonlySet<string>,
  eventPermissions: ReadonlySet<string>,
  requiredKey: string,
): boolean =>
  workspacePermissions.has(requiredKey) || eventPermissions.has(requiredKey);
