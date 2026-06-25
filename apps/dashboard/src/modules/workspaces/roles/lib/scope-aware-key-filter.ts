export type RoleScopeValue = "WORKSPACE" | "EVENT";

export type PermissionCatalogLike = {
  key: string;
};

const EVENT_ROLE_PERMISSION_KEYS = new Set([
  "event.view",
  "event.update",
  "event.archive",
  "event.restore",
  "event.delete",
  "event.settings.manage",
  "event.members.manage",
  "event.templates.manage",
  "event.activity.view",
  "guestlist.view",
  "guestlist.create",
  "guestlist.update",
  "guestlist.archive",
  "guestlist.restore",
  "guestlist.reorder",
  "guestlist.custom_fields.view",
  "guestlist.custom_fields.manage",
  "item.view",
  "item.create",
  "item.update",
  "item.archive",
  "item.restore",
  "item.reorder",
  "item.assign",
  "item.approve",
  "item.issue",
  "checkin.view",
  "checkin.perform",
  "checkin.undo",
  "attendee.view",
  "attendee.create",
  "attendee.update",
  "attendee.delete",
  "attendee.restore",
  "attendee.approve",
  "attendee.decline",
  "attendee.change_guestlist",
  "attendee.remarks.view",
  "attendee.remarks.manage",
  "attendee.related.view",
  "attendee.related.manage",
  "attendee.activity.view",
]);

/** Filters catalog permissions to the keys a role scope can actually hold. */
export const filterPermissionsForRoleScope = <
  TPermission extends PermissionCatalogLike,
>(
  permissions: readonly TPermission[],
  scope: RoleScopeValue,
): TPermission[] => {
  if (scope === "WORKSPACE") return [...permissions];
  return permissions.filter((permission) =>
    EVENT_ROLE_PERMISSION_KEYS.has(permission.key),
  );
};
