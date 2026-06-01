import { roleGrantsAllEvents } from "@runsheet/validation";

type RoleLike = {
  permissions?: readonly { key: string }[] | null;
  permissionKeys?: readonly string[] | null;
};

/** Pulls a flat list of permission keys from either a `permissions` or `permissionKeys` shape. */
const collectKeys = (role: RoleLike): readonly string[] => {
  if (role.permissionKeys && role.permissionKeys.length > 0) {
    return role.permissionKeys;
  }
  if (role.permissions && role.permissions.length > 0) {
    return role.permissions.map((entry) => entry.key);
  }
  return [];
};

/**
 * True when the supplied workspace role grants workspace-wide event access via
 * any operational event permission. Drives the invite dialog's read-only
 * "All events" branch.
 */
export const roleCollapsesToAllEvents = (role: RoleLike): boolean =>
  roleGrantsAllEvents(collectKeys(role));
