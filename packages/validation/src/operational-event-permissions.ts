/**
 * Workspace-role permission keys that imply workspace-wide event access.
 *
 * A workspace role whose permission set contains any one of these keys is
 * treated as granting the holder access to every event in the workspace.
 * Backend `WorkspaceMember.eventAccessSummary.allEvents` and the dashboard's
 * all-events-collapse predicate both consume this list.
 *
 * Keep in sync with `docs/domains/users-roles-and-permissions.md`.
 */
export const OPERATIONAL_EVENT_PERMISSION_KEYS = [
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
  "order.view",
  "order.create",
  "order.update",
  "order.delete",
  "order.send",
  "order.approve",
  "order.decline",
  "order.request_changes",
  "order.reopen",
  "order.close",
  "order.portal.manage",
  "order.activity.view",
] as const;

export type OperationalEventPermissionKey =
  (typeof OPERATIONAL_EVENT_PERMISSION_KEYS)[number];

const OPERATIONAL_EVENT_PERMISSION_KEY_SET: ReadonlySet<string> = new Set(
  OPERATIONAL_EVENT_PERMISSION_KEYS,
);

/** True when at least one of the supplied permission keys is operational-event. */
export const roleGrantsAllEvents = (
  permissionKeys: readonly string[],
): boolean =>
  permissionKeys.some((key) => OPERATIONAL_EVENT_PERMISSION_KEY_SET.has(key));
