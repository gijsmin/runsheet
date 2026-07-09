import { PERMISSION_KEYS, type PermissionKey } from "./permissions.constants";

// Declared locally (not imported from @runsheet/database) so this package never
// depends on the database layer — the in-package seeder imports these roles, and
// importing @runsheet/database here would create a cycle. The DB schema keeps its
// own `roleScopeEnum`/`RoleScope`; this union is structurally identical.
export type RoleScope = "workspace" | "event";

export type SystemRoleSeed = {
  readonly scope: RoleScope;
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly permissions: readonly PermissionKey[];
};

// Admin: every catalog key EXCEPT workspace role mutation, lifecycle, and billing-management keys.
const ADMIN_EXCLUDED_KEYS = new Set<PermissionKey>([
  "workspace.roles.create",
  "workspace.roles.update",
  "workspace.roles.delete",
  "workspace.roles.restore",
  "workspace.roles.permissions.update",
  "workspace.deactivate",
  "workspace.restore",
  "workspace.billing.manage",
  "workspace.billing.change_plan",
  "workspace.billing.open_portal",
]);

const OWNER_PERMISSIONS: readonly PermissionKey[] = PERMISSION_KEYS;
const ADMIN_PERMISSIONS: readonly PermissionKey[] = PERMISSION_KEYS.filter(
  (k) => !ADMIN_EXCLUDED_KEYS.has(k),
);
const ALL_GUESTLIST_PERMISSIONS: readonly PermissionKey[] = [
  "guestlist.view",
  "guestlist.create",
  "guestlist.update",
  "guestlist.archive",
  "guestlist.restore",
  "guestlist.reorder",
  "guestlist.custom_fields.view",
  "guestlist.custom_fields.manage",
];
const READONLY_GUESTLIST_PERMISSIONS: readonly PermissionKey[] = [
  "guestlist.view",
  "guestlist.custom_fields.view",
];
const ALL_ITEM_PERMISSIONS: readonly PermissionKey[] = [
  "item.view",
  "item.create",
  "item.update",
  "item.archive",
  "item.restore",
  "item.reorder",
];
const READONLY_ITEM_PERMISSIONS: readonly PermissionKey[] = ["item.view"];
// Check-in operational set (0035): view + perform + undo. `item.issue` (issuing +
// undo-issuing) is granted explicitly alongside it where a role needs it.
const ALL_CHECKIN_PERMISSIONS: readonly PermissionKey[] = [
  "checkin.view",
  "checkin.perform",
  "checkin.undo",
];
// Full attendee management set: every attendee.* key + item.assign (0029 spec
// §Permissions). Granted to Event Manager (Owner/Admin receive it through the
// full catalog).
const ALL_ATTENDEE_PERMISSIONS: readonly PermissionKey[] = [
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
  "item.assign",
  "item.approve",
];
// Event Guestlist Manager subset: create/update/move + remarks/related manage +
// item.assign + item.approve, but NOT attendee approve/decline/delete/restore
// (reserved to Event Manager / Owner / Admin per the matrix).
const GUESTLIST_MANAGER_ATTENDEE_PERMISSIONS: readonly PermissionKey[] = [
  "attendee.view",
  "attendee.create",
  "attendee.update",
  "attendee.change_guestlist",
  "attendee.remarks.view",
  "attendee.remarks.manage",
  "attendee.related.view",
  "attendee.related.manage",
  "attendee.activity.view",
  "item.assign",
  "item.approve",
];
// Event Viewer: read-only attendee access (no item.assign).
const READONLY_ATTENDEE_PERMISSIONS: readonly PermissionKey[] = [
  "attendee.view",
  "attendee.remarks.view",
  "attendee.related.view",
  "attendee.activity.view",
];

// Order permission grants (0032, spec §Permissions). Owner/Admin receive all
// order keys through the full catalog; Event Manager holds the full family;
// review-adjacent and read-only roles get view + activity only (child review
// rides on their existing attendee.*/item.approve keys).
const ALL_ORDER_PERMISSIONS: readonly PermissionKey[] = [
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
];
const READONLY_ORDER_PERMISSIONS: readonly PermissionKey[] = [
  "order.view",
  "order.activity.view",
];

// Partner permission grants (0030). Owner + Admin receive every partner.* key
// automatically through the full catalog. The Event-Creator write grant and
// the read-only grants below are an explicit maintainer decision (2026-05-30)
// that overrides the conservative Owner/Admin-only default recorded in
// docs/tasks/0030-workspace-partners-and-partner-contacts/01-implementation-readiness-and-scope-decisions.md.
const EVENT_CREATOR_PARTNER_PERMISSIONS: readonly PermissionKey[] = [
  "partner.view",
  "partner.create",
  "partner.update",
  "partner.contacts.view",
  "partner.contacts.create",
  "partner.contacts.update",
  "partner.contacts.restore",
  "partner.activity.view",
];
const READONLY_PARTNER_PERMISSIONS: readonly PermissionKey[] = [
  "partner.view",
  "partner.contacts.view",
];

export const SYSTEM_WORKSPACE_ROLES: readonly SystemRoleSeed[] = [
  {
    scope: "workspace",
    key: "owner",
    name: "Owner",
    description: "",
    permissions: OWNER_PERMISSIONS,
  },
  {
    scope: "workspace",
    key: "admin",
    name: "Admin",
    description: "",
    permissions: ADMIN_PERMISSIONS,
  },
  {
    scope: "workspace",
    key: "event_creator",
    name: "Event Creator",
    description: "",
    permissions: [
      "workspace.view",
      "event.create",
      ...EVENT_CREATOR_PARTNER_PERMISSIONS,
    ],
  },
  {
    scope: "workspace",
    key: "guestlist_manager",
    name: "Guestlist Manager",
    description: "",
    permissions: ["workspace.view", ...READONLY_PARTNER_PERMISSIONS],
  },
  {
    scope: "workspace",
    key: "checkin_staff",
    name: "Check-in Staff",
    description: "",
    permissions: ["workspace.view", ...READONLY_PARTNER_PERMISSIONS],
  },
  {
    scope: "workspace",
    key: "viewer",
    name: "Viewer",
    description: "",
    permissions: ["workspace.view", ...READONLY_PARTNER_PERMISSIONS],
  },
];

export const SYSTEM_EVENT_ROLES: readonly SystemRoleSeed[] = [
  {
    scope: "event",
    key: "event_manager",
    name: "Event Manager",
    description: "",
    permissions: [
      "event.view",
      "event.update",
      "event.archive",
      "event.restore",
      "event.delete",
      "event.settings.manage",
      "event.members.manage",
      "event.templates.manage",
      "event.activity.view",
      ...ALL_GUESTLIST_PERMISSIONS,
      ...ALL_ITEM_PERMISSIONS,
      ...ALL_ATTENDEE_PERMISSIONS,
      ...ALL_CHECKIN_PERMISSIONS,
      ...ALL_ORDER_PERMISSIONS,
      "item.issue",
    ],
  },
  {
    scope: "event",
    key: "guestlist_manager",
    name: "Guestlist Manager",
    description: "",
    permissions: [
      "event.view",
      "event.activity.view",
      ...ALL_GUESTLIST_PERMISSIONS,
      ...GUESTLIST_MANAGER_ATTENDEE_PERMISSIONS,
      ...READONLY_ORDER_PERMISSIONS,
    ],
  },
  {
    scope: "event",
    key: "checkin_staff",
    name: "Check-in Staff",
    description: "",
    permissions: [
      "event.view",
      "attendee.view",
      "item.view",
      "order.view",
      "item.issue",
      // 0035 check-in "Approve & issue": approving a pending item before issuing
      // it is part of the on-the-ground fulfilment path, so check-in staff hold
      // the item approval lifecycle (item.approve) alongside item.issue.
      "item.approve",
      ...ALL_CHECKIN_PERMISSIONS,
    ],
  },
  // Item Assigner: can assign items (review-first → creates pending rows) but
  // CANNOT approve them. The minimal surrounding keys are what the dashboard
  // needs to open the attendee detail pane (`attendee.view`), list assignable
  // items for the picker (`item.view`), and reach the event (`event.view`).
  // Deliberately excludes `item.approve` and the approval lifecycle.
  {
    scope: "event",
    key: "item_assigner",
    name: "Item Assigner",
    description: "",
    permissions: ["event.view", "attendee.view", "item.view", "item.assign"],
  },
  {
    scope: "event",
    key: "viewer",
    name: "Viewer",
    description: "",
    permissions: [
      "event.view",
      "event.activity.view",
      "checkin.view",
      ...READONLY_GUESTLIST_PERMISSIONS,
      ...READONLY_ITEM_PERMISSIONS,
      ...READONLY_ATTENDEE_PERMISSIONS,
      ...READONLY_ORDER_PERMISSIONS,
    ],
  },
];
