import { OPERATIONAL_EVENT_PERMISSION_KEYS } from "@runsheet/validation";

// Spec 0001 defines permission keys and categories, not product copy.
// Labels intentionally echo keys and descriptions are empty placeholders.

type PermissionCategory =
  | "workspace"
  | "billing"
  | "members"
  | "roles"
  | "events"
  | "guestlists"
  | "items"
  | "checkin"
  | "attendees"
  | "orders"
  | "partners"
  | "activity";

type CatalogEntry<TKey extends string = string> = {
  readonly key: TKey;
  readonly label: string;
  readonly description: string;
  readonly category: PermissionCategory;
};

const entry = <TKey extends string>(
  key: TKey,
  category: PermissionCategory,
): {
  readonly key: TKey;
  readonly label: TKey;
  readonly description: "";
  readonly category: PermissionCategory;
} => ({ key, label: key, description: "", category });

// Order matches spec §Permission catalog (workspace, billing, members, roles, events, guestlists, items, checkin, attendees, partners, activity).
export const PERMISSION_CATALOG = [
  // Workspace (5)
  entry("workspace.view", "workspace"),
  entry("workspace.update", "workspace"),
  entry("workspace.manage_settings", "workspace"),
  entry("workspace.deactivate", "workspace"),
  entry("workspace.restore", "workspace"),
  // Billing (5)
  entry("workspace.billing.view", "billing"),
  entry("workspace.billing.view_invoices", "billing"),
  entry("workspace.billing.change_plan", "billing"),
  entry("workspace.billing.open_portal", "billing"),
  entry("workspace.billing.manage", "billing"),
  // Members (4)
  entry("workspace.members.view", "members"),
  entry("workspace.members.invite", "members"),
  entry("workspace.members.update", "members"),
  entry("workspace.members.remove", "members"),
  // Roles (7)
  entry("workspace.roles.view", "roles"),
  entry("workspace.roles.create", "roles"),
  entry("workspace.roles.update", "roles"),
  entry("workspace.roles.delete", "roles"),
  entry("workspace.roles.restore", "roles"),
  entry("workspace.roles.permissions.update", "roles"),
  entry("workspace.permissions.view", "roles"),
  // Events (9) — event.activity.view is categorized as "activity" per spec §Permission catalog
  entry("event.create", "events"),
  entry("event.view", "events"),
  entry("event.update", "events"),
  entry("event.archive", "events"),
  entry("event.restore", "events"),
  entry("event.delete", "events"),
  entry("event.settings.manage", "events"),
  entry("event.members.manage", "events"),
  entry("event.templates.manage", "events"),
  // Guestlists (8)
  entry("guestlist.view", "guestlists"),
  entry("guestlist.create", "guestlists"),
  entry("guestlist.update", "guestlists"),
  entry("guestlist.archive", "guestlists"),
  entry("guestlist.restore", "guestlists"),
  entry("guestlist.reorder", "guestlists"),
  entry("guestlist.custom_fields.view", "guestlists"),
  entry("guestlist.custom_fields.manage", "guestlists"),
  // Items (9) — item.assign gates internal assign/remove; item.approve gates the
  // assigned-item approval lifecycle (approve/decline/revoke/restore); item.issue
  // gates issuing + undo-issuing (0035).
  entry("item.view", "items"),
  entry("item.create", "items"),
  entry("item.update", "items"),
  entry("item.archive", "items"),
  entry("item.restore", "items"),
  entry("item.reorder", "items"),
  entry("item.assign", "items"),
  entry("item.approve", "items"),
  entry("item.issue", "items"),
  // Checkin (3) — event-scoped (0035), from docs/domains/check-in.md §Suggested Check-in Permissions
  entry("checkin.view", "checkin"),
  entry("checkin.perform", "checkin"),
  entry("checkin.undo", "checkin"),
  // Attendees (13) — event-scoped, verbatim from docs/domains/attendees.md §Permissions (0029)
  entry("attendee.view", "attendees"),
  entry("attendee.create", "attendees"),
  entry("attendee.update", "attendees"),
  entry("attendee.delete", "attendees"),
  entry("attendee.restore", "attendees"),
  entry("attendee.approve", "attendees"),
  entry("attendee.decline", "attendees"),
  entry("attendee.change_guestlist", "attendees"),
  entry("attendee.remarks.view", "attendees"),
  entry("attendee.remarks.manage", "attendees"),
  entry("attendee.related.view", "attendees"),
  entry("attendee.related.manage", "attendees"),
  entry("attendee.activity.view", "attendees"),
  // Orders (12) — event-scoped (0032, D11 trimmed set: no lock-style key; one
  // order.portal.manage covers reveal/copy link, regenerate key, revoke portal,
  // resend invite). Child review reuses attendee.approve/decline + item.approve.
  entry("order.view", "orders"),
  entry("order.create", "orders"),
  entry("order.update", "orders"),
  entry("order.delete", "orders"),
  entry("order.send", "orders"),
  entry("order.approve", "orders"),
  entry("order.decline", "orders"),
  entry("order.request_changes", "orders"),
  entry("order.reopen", "orders"),
  entry("order.close", "orders"),
  entry("order.portal.manage", "orders"),
  entry("order.activity.view", "orders"),
  // Partners (11) — workspace-scoped (0030)
  entry("partner.view", "partners"),
  entry("partner.create", "partners"),
  entry("partner.update", "partners"),
  entry("partner.archive", "partners"),
  entry("partner.restore", "partners"),
  entry("partner.contacts.view", "partners"),
  entry("partner.contacts.create", "partners"),
  entry("partner.contacts.update", "partners"),
  entry("partner.contacts.archive", "partners"),
  entry("partner.contacts.restore", "partners"),
  entry("partner.activity.view", "partners"),
  // Activity (2)
  entry("activity.view", "activity"),
  entry("event.activity.view", "activity"),
] as const satisfies readonly CatalogEntry[];

export type PermissionKey = (typeof PERMISSION_CATALOG)[number]["key"];
export type PermissionCatalogEntry = CatalogEntry<PermissionKey>;

// Flat list of catalog keys in canonical order.
export const PERMISSION_KEYS: readonly PermissionKey[] = PERMISSION_CATALOG.map(
  (e) => e.key,
);

const OWNER_ONLY_WORKSPACE_PERMISSION_SET: ReadonlySet<PermissionKey> = new Set(
  ["workspace.deactivate", "workspace.restore"],
);

export const ASSIGNABLE_WORKSPACE_PERMISSIONS: readonly PermissionKey[] =
  PERMISSION_KEYS.filter(
    (key) => !OWNER_ONLY_WORKSPACE_PERMISSION_SET.has(key),
  );

// event.create is intentionally excluded from EVENT_PERMISSIONS because it is
// granted via workspace roles (the spec checks it at workspace scope — no
// target event exists when an event is being created). activity.view and all
// workspace.* keys are workspace-scoped only.
const EVENT_ELIGIBLE_KEYS: ReadonlySet<PermissionKey> = new Set(
  OPERATIONAL_EVENT_PERMISSION_KEYS satisfies readonly PermissionKey[],
);

export const EVENT_PERMISSIONS: readonly PermissionKey[] =
  PERMISSION_KEYS.filter((k) => EVENT_ELIGIBLE_KEYS.has(k));
