import { describe, expect, it } from "vitest";
import {
  EVENT_PERMISSIONS,
  PERMISSION_KEYS,
  type PermissionKey,
  SYSTEM_EVENT_ROLES,
  SYSTEM_WORKSPACE_ROLES,
} from "./index";

const ITEM_DEFINITION_PERMISSION_KEYS: readonly PermissionKey[] = [
  "item.view",
  "item.create",
  "item.update",
  "item.archive",
  "item.restore",
  "item.reorder",
];
// Full item set = definition keys + item.assign + item.approve + item.issue.
const ALL_ITEM_PERMISSION_KEYS: readonly PermissionKey[] = [
  ...ITEM_DEFINITION_PERMISSION_KEYS,
  "item.assign",
  "item.approve",
  "item.issue",
];

const ALL_PARTNER_PERMISSION_KEYS: readonly PermissionKey[] = [
  "partner.view",
  "partner.create",
  "partner.update",
  "partner.archive",
  "partner.restore",
  "partner.contacts.view",
  "partner.contacts.create",
  "partner.contacts.update",
  "partner.contacts.archive",
  "partner.contacts.restore",
  "partner.activity.view",
];

const partnerPermissionsOnly = (
  permissions: readonly PermissionKey[] | undefined,
): PermissionKey[] =>
  [...(permissions ?? [])]
    .filter((permission) => permission.startsWith("partner."))
    .sort();

const itemPermissionsOnly = (
  permissions: readonly PermissionKey[] | undefined,
): PermissionKey[] =>
  [...(permissions ?? [])]
    .filter((permission) => permission.startsWith("item."))
    .sort();

describe("Permission derivation", () => {
  it("EVENT_PERMISSIONS excludes workspace.*, event.create, and activity.view", () => {
    expect(EVENT_PERMISSIONS).not.toContain("event.create");
    expect(EVENT_PERMISSIONS).not.toContain("activity.view");
    for (const k of EVENT_PERMISSIONS)
      expect(k.startsWith("workspace.")).toBe(false);
  });

  it("includes item permissions in the catalog and event permission list", () => {
    expect(PERMISSION_KEYS).toEqual(
      expect.arrayContaining([...ALL_ITEM_PERMISSION_KEYS]),
    );
    expect(EVENT_PERMISSIONS).toEqual(
      expect.arrayContaining([...ALL_ITEM_PERMISSION_KEYS]),
    );
    expect(PERMISSION_KEYS).not.toContain("item.delete");
    expect(PERMISSION_KEYS).not.toContain("item.activity.view");
  });

  it("admin's permission set excludes role mutations, lifecycle keys, and billing management keys", () => {
    const admin = SYSTEM_WORKSPACE_ROLES.find((r) => r.key === "admin");
    expect(admin).toBeDefined();
    const adminSet = new Set(admin?.permissions);
    const excluded: readonly PermissionKey[] = [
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
    ];
    for (const k of excluded) expect(adminSet.has(k)).toBe(false);
    for (const k of PERMISSION_KEYS) {
      if (!excluded.includes(k)) expect(adminSet.has(k)).toBe(true);
    }
  });

  it("assigns guestlist permissions to the approved system event roles", () => {
    const byKey = new Map(SYSTEM_EVENT_ROLES.map((role) => [role.key, role]));
    expect(byKey.get("event_manager")?.permissions).toEqual(
      expect.arrayContaining([
        "guestlist.view",
        "guestlist.create",
        "guestlist.update",
        "guestlist.archive",
        "guestlist.restore",
        "guestlist.reorder",
        "guestlist.custom_fields.view",
        "guestlist.custom_fields.manage",
      ]),
    );
    expect(byKey.get("guestlist_manager")?.permissions).toEqual(
      expect.arrayContaining([
        "guestlist.view",
        "guestlist.create",
        "guestlist.update",
        "guestlist.archive",
        "guestlist.restore",
        "guestlist.reorder",
        "guestlist.custom_fields.view",
        "guestlist.custom_fields.manage",
      ]),
    );
    expect(byKey.get("viewer")?.permissions).toEqual(
      expect.arrayContaining([
        "guestlist.view",
        "guestlist.custom_fields.view",
      ]),
    );
    expect(byKey.get("viewer")?.permissions).not.toContain(
      "guestlist.custom_fields.manage",
    );
    expect(byKey.get("checkin_staff")?.permissions).not.toContain(
      "guestlist.view",
    );
  });

  it("assigns item permissions only to the approved system roles", () => {
    const workspaceRoles = new Map(
      SYSTEM_WORKSPACE_ROLES.map((role) => [role.key, role]),
    );
    const eventRoles = new Map(
      SYSTEM_EVENT_ROLES.map((role) => [role.key, role]),
    );
    const allItemKeys = [...ALL_ITEM_PERMISSION_KEYS].sort();

    // Owner/Admin hold every catalog item key (incl. item.assign).
    expect(
      itemPermissionsOnly(workspaceRoles.get("owner")?.permissions),
    ).toEqual(allItemKeys);
    expect(
      itemPermissionsOnly(workspaceRoles.get("admin")?.permissions),
    ).toEqual(allItemKeys);
    expect(
      itemPermissionsOnly(workspaceRoles.get("event_creator")?.permissions),
    ).toEqual([]);
    expect(
      itemPermissionsOnly(workspaceRoles.get("guestlist_manager")?.permissions),
    ).toEqual([]);
    expect(
      itemPermissionsOnly(workspaceRoles.get("checkin_staff")?.permissions),
    ).toEqual([]);
    expect(
      itemPermissionsOnly(workspaceRoles.get("viewer")?.permissions),
    ).toEqual([]);

    // Event Manager holds every item key incl. item.assign.
    expect(
      itemPermissionsOnly(eventRoles.get("event_manager")?.permissions),
    ).toEqual(allItemKeys);
    // Event Guestlist Manager gets item.assign + item.approve but no
    // item-definition keys.
    expect(
      itemPermissionsOnly(eventRoles.get("guestlist_manager")?.permissions),
    ).toEqual(["item.approve", "item.assign"]);
    // Check-in Staff can view, issue, and approve items (0035 "Approve & issue")
    // but holds no item-definition or assign keys.
    expect(
      itemPermissionsOnly(eventRoles.get("checkin_staff")?.permissions),
    ).toEqual(["item.approve", "item.issue", "item.view"]);
    // Item Assigner can assign + view items but cannot approve them.
    expect(
      itemPermissionsOnly(eventRoles.get("item_assigner")?.permissions),
    ).toEqual(["item.assign", "item.view"]);
    expect(eventRoles.get("item_assigner")?.permissions).not.toContain(
      "item.approve",
    );
    // Event Viewer keeps read-only item.view only (no item.assign).
    expect(itemPermissionsOnly(eventRoles.get("viewer")?.permissions)).toEqual([
      "item.view",
    ]);
  });

  it("assigns attendee permissions per the 0029 role matrix", () => {
    const workspaceRoles = new Map(
      SYSTEM_WORKSPACE_ROLES.map((role) => [role.key, role]),
    );
    const eventRoles = new Map(
      SYSTEM_EVENT_ROLES.map((role) => [role.key, role]),
    );
    const attendeeOnly = (
      permissions: readonly PermissionKey[] | undefined,
    ): PermissionKey[] =>
      [...(permissions ?? [])]
        .filter((permission) => permission.startsWith("attendee."))
        .sort();

    const allAttendeeKeys: readonly PermissionKey[] = [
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
    ];

    // Owner/Admin hold every attendee key through the full catalog.
    expect(attendeeOnly(workspaceRoles.get("owner")?.permissions)).toEqual(
      [...allAttendeeKeys].sort(),
    );
    expect(attendeeOnly(workspaceRoles.get("admin")?.permissions)).toEqual(
      [...allAttendeeKeys].sort(),
    );

    expect(attendeeOnly(eventRoles.get("event_manager")?.permissions)).toEqual(
      [...allAttendeeKeys].sort(),
    );
    // Guestlist Manager: no approve/decline/delete/restore.
    expect(
      attendeeOnly(eventRoles.get("guestlist_manager")?.permissions),
    ).toEqual(
      [
        "attendee.view",
        "attendee.create",
        "attendee.update",
        "attendee.change_guestlist",
        "attendee.remarks.view",
        "attendee.remarks.manage",
        "attendee.related.view",
        "attendee.related.manage",
        "attendee.activity.view",
      ].sort(),
    );
    // Viewer: read-only attendee keys.
    expect(attendeeOnly(eventRoles.get("viewer")?.permissions)).toEqual(
      [
        "attendee.view",
        "attendee.remarks.view",
        "attendee.related.view",
        "attendee.activity.view",
      ].sort(),
    );
    // Check-in Staff: attendee.view only in this spec.
    expect(attendeeOnly(eventRoles.get("checkin_staff")?.permissions)).toEqual([
      "attendee.view",
    ]);
  });

  it("assigns checkin permissions per the 0035 role matrix", () => {
    const workspaceRoles = new Map(
      SYSTEM_WORKSPACE_ROLES.map((role) => [role.key, role]),
    );
    const eventRoles = new Map(
      SYSTEM_EVENT_ROLES.map((role) => [role.key, role]),
    );
    const checkinOnly = (
      permissions: readonly PermissionKey[] | undefined,
    ): PermissionKey[] =>
      [...(permissions ?? [])]
        .filter((permission) => permission.startsWith("checkin."))
        .sort();
    const allCheckinKeys: readonly PermissionKey[] = [
      "checkin.perform",
      "checkin.undo",
      "checkin.view",
    ];

    // checkin.* is event-eligible (gates the event-scoped check-in mutations).
    for (const k of allCheckinKeys) expect(EVENT_PERMISSIONS).toContain(k);
    // Owner/Admin hold every checkin key through the full catalog.
    expect(checkinOnly(workspaceRoles.get("owner")?.permissions)).toEqual([
      ...allCheckinKeys,
    ]);
    expect(checkinOnly(workspaceRoles.get("admin")?.permissions)).toEqual([
      ...allCheckinKeys,
    ]);
    // Event Manager + Check-in Staff: all three checkin keys.
    expect(checkinOnly(eventRoles.get("event_manager")?.permissions)).toEqual([
      ...allCheckinKeys,
    ]);
    expect(checkinOnly(eventRoles.get("checkin_staff")?.permissions)).toEqual([
      ...allCheckinKeys,
    ]);
    // Viewer: checkin.view only.
    expect(checkinOnly(eventRoles.get("viewer")?.permissions)).toEqual([
      "checkin.view",
    ]);
    // Guestlist Manager + Item Assigner: none of the checkin keys.
    expect(
      checkinOnly(eventRoles.get("guestlist_manager")?.permissions),
    ).toEqual([]);
    expect(checkinOnly(eventRoles.get("item_assigner")?.permissions)).toEqual(
      [],
    );
  });

  it("includes the 11 workspace-scoped partner permission keys in the catalog", () => {
    expect(PERMISSION_KEYS).toEqual(
      expect.arrayContaining([...ALL_PARTNER_PERMISSION_KEYS]),
    );
    // Hard delete is administrative-only — not an MVP product permission.
    expect(PERMISSION_KEYS).not.toContain("partner.delete");
    expect(PERMISSION_KEYS).not.toContain("partner.contacts.delete");
  });

  it("never makes a partner.* key event-eligible (workspace-scoped only)", () => {
    for (const k of EVENT_PERMISSIONS) {
      expect(k.startsWith("partner.")).toBe(false);
    }
  });

  it("seeds partner permissions per the approved 0030 workspace-role matrix", () => {
    const workspaceRoles = new Map(
      SYSTEM_WORKSPACE_ROLES.map((role) => [role.key, role]),
    );

    // Owner + Admin hold every partner key through the full catalog.
    expect(
      partnerPermissionsOnly(workspaceRoles.get("owner")?.permissions),
    ).toEqual([...ALL_PARTNER_PERMISSION_KEYS].sort());
    expect(
      partnerPermissionsOnly(workspaceRoles.get("admin")?.permissions),
    ).toEqual([...ALL_PARTNER_PERMISSION_KEYS].sort());
    // Event Creator: write subset (no archive/restore, no contacts.archive).
    expect(
      partnerPermissionsOnly(workspaceRoles.get("event_creator")?.permissions),
    ).toEqual(
      [
        "partner.view",
        "partner.create",
        "partner.update",
        "partner.contacts.view",
        "partner.contacts.create",
        "partner.contacts.update",
        "partner.contacts.restore",
        "partner.activity.view",
      ].sort(),
    );
    // Guestlist Manager / Check-in Staff / Viewer: read-only partner access.
    for (const key of ["guestlist_manager", "checkin_staff", "viewer"]) {
      expect(
        partnerPermissionsOnly(workspaceRoles.get(key)?.permissions),
      ).toEqual(["partner.contacts.view", "partner.view"]);
    }
  });

  it("seeds order permissions per the 0032 role matrix (12 keys, event-eligible)", () => {
    const allOrderKeys = [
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
    const orderOnly = (
      permissions: readonly PermissionKey[] | undefined,
    ): PermissionKey[] =>
      (permissions ?? []).filter((key) => key.startsWith("order.")).sort();

    // Exactly the 12 D11 keys exist — no lock key, no split portal keys.
    expect(
      PERMISSION_KEYS.filter((key) => key.startsWith("order.")).sort(),
    ).toEqual([...allOrderKeys].sort());
    expect(PERMISSION_KEYS).not.toContain("order.lock");
    for (const dropped of [
      "order.portal.view_link",
      "order.portal.regenerate",
      "order.portal.revoke",
      "order.portal.resend",
    ]) {
      expect(PERMISSION_KEYS).not.toContain(dropped);
    }
    // Every order key is event-eligible.
    for (const key of allOrderKeys) {
      expect(EVENT_PERMISSIONS).toContain(key);
    }

    const workspaceRoles = new Map(
      SYSTEM_WORKSPACE_ROLES.map((role) => [role.key, role]),
    );
    const eventRoles = new Map(
      SYSTEM_EVENT_ROLES.map((role) => [role.key, role]),
    );

    // Owner/Admin: all order keys through the full catalog.
    expect(orderOnly(workspaceRoles.get("owner")?.permissions)).toEqual(
      [...allOrderKeys].sort(),
    );
    expect(orderOnly(workspaceRoles.get("admin")?.permissions)).toEqual(
      [...allOrderKeys].sort(),
    );
    // Event Manager: the full order family.
    expect(orderOnly(eventRoles.get("event_manager")?.permissions)).toEqual(
      [...allOrderKeys].sort(),
    );
    // Event Guestlist Manager + Event Viewer: view + activity only.
    expect(orderOnly(eventRoles.get("guestlist_manager")?.permissions)).toEqual(
      ["order.activity.view", "order.view"],
    );
    expect(orderOnly(eventRoles.get("viewer")?.permissions)).toEqual([
      "order.activity.view",
      "order.view",
    ]);
    // Check-in Staff: order.view only.
    expect(orderOnly(eventRoles.get("checkin_staff")?.permissions)).toEqual([
      "order.view",
    ]);
    // Item Assigner: no order keys.
    expect(orderOnly(eventRoles.get("item_assigner")?.permissions)).toEqual([]);
  });
});
