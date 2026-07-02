const EVENT_SETTINGS_MANAGE = "event.settings.manage";
const EVENT_UPDATE = "event.update";
const WORKSPACE_SETTINGS_PERMISSIONS = new Set([
  "workspace.view",
  "workspace.manage_settings",
  "workspace.update",
]);

/** Returns whether the event Settings nav entry should be visible. */
export const canManageEventSettings = (
  permissionKeys: readonly string[],
): boolean =>
  permissionKeys.includes("event.view") ||
  permissionKeys.includes(EVENT_SETTINGS_MANAGE) ||
  permissionKeys.includes("event.members.manage");

/**
 * Returns whether the event General settings edit affordances should be enabled.
 * The backend authorizes identity/image/date edits with `event.update`; the
 * Settings surface additionally requires `event.settings.manage`, so editing is
 * offered only when the viewer holds both keys (the backend stays authoritative).
 */
export const canEditEventSettings = (
  permissionKeys: readonly string[],
): boolean =>
  permissionKeys.includes(EVENT_SETTINGS_MANAGE) &&
  permissionKeys.includes(EVENT_UPDATE);

/** Returns whether workspace settings navigation should be visible. */
export const canViewWorkspaceSettings = (
  permissionKeys: readonly string[],
): boolean =>
  permissionKeys.some((key) => WORKSPACE_SETTINGS_PERMISSIONS.has(key));
