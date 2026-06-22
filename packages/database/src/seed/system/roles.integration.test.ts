import {
  PERMISSION_KEYS,
  type PermissionKey,
  SYSTEM_WORKSPACE_ROLES,
} from "@runsheet/auth/permissions";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Db } from "../../index";
import * as schema from "../../index";
import { roles } from "../../index";
import {
  getTestDatabaseUrl,
  runTestMigrations,
  truncateAll,
} from "../../test/helpers/db";
import { seedSystemData } from "./index";

const SKIP = !getTestDatabaseUrl();
// Full item set = definition keys + item.assign + item.approve + item.issue.
const ALL_ITEM_PERMISSION_KEYS: readonly PermissionKey[] = [
  "item.view",
  "item.create",
  "item.update",
  "item.archive",
  "item.restore",
  "item.reorder",
  "item.assign",
  "item.approve",
  "item.issue",
];

const itemPermissionsOnly = (
  permissions: readonly string[] | null | undefined,
): string[] =>
  [...(permissions ?? [])]
    .filter((permission) => permission.startsWith("item."))
    .sort();

const attendeePermissionsOnly = (
  permissions: readonly string[] | null | undefined,
): string[] =>
  [...(permissions ?? [])]
    .filter((permission) => permission.startsWith("attendee."))
    .sort();

const checkinPermissionsOnly = (
  permissions: readonly string[] | null | undefined,
): string[] =>
  [...(permissions ?? [])]
    .filter((permission) => permission.startsWith("checkin."))
    .sort();

const ALL_ATTENDEE_PERMISSION_KEYS: readonly PermissionKey[] = [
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

describe.skipIf(SKIP)("seedSystemData integration", () => {
  let pg: ReturnType<typeof postgres>;
  let db: Db;

  beforeAll(async () => {
    const url = getTestDatabaseUrl();
    if (!url) return;
    await runTestMigrations(url);
    pg = postgres(url, { max: 1 });
    db = drizzle(pg, { schema });
  });

  afterAll(async () => {
    if (pg) await pg.end({ timeout: 5 });
  });

  beforeEach(async () => {
    await truncateAll(db);
  });

  it("inserts six system workspace roles and five system event roles", async () => {
    await seedSystemData(db);
    const rows = await db.select().from(roles).where(eq(roles.isSystem, true));
    expect(rows.length).toBe(11);

    const wsKeys = rows
      .filter((r) => r.scope === "workspace")
      .map((r) => r.key)
      .sort();
    expect(wsKeys).toEqual(
      [
        "owner",
        "admin",
        "event_creator",
        "guestlist_manager",
        "checkin_staff",
        "viewer",
      ].sort(),
    );

    const evKeys = rows
      .filter((r) => r.scope === "event")
      .map((r) => r.key)
      .sort();
    expect(evKeys).toEqual(
      [
        "event_manager",
        "guestlist_manager",
        "checkin_staff",
        "item_assigner",
        "viewer",
      ].sort(),
    );
  });

  it("seeds workspaceId = null and isSystem = true on every system role", async () => {
    await seedSystemData(db);
    const rows = await db.select().from(roles).where(eq(roles.isSystem, true));
    for (const r of rows) {
      expect(r.workspaceId).toBeNull();
      expect(r.isSystem).toBe(true);
    }
  });

  it("owner is resolvable by (key, scope, isSystem) and carries every catalog key", async () => {
    await seedSystemData(db);
    const found = await db
      .select()
      .from(roles)
      .where(
        and(
          eq(roles.key, "owner"),
          eq(roles.scope, "workspace"),
          eq(roles.isSystem, true),
        ),
      )
      .limit(1);
    expect(found.length).toBe(1);
    expect(new Set(found[0]?.permissions ?? [])).toEqual(
      new Set(PERMISSION_KEYS),
    );
  });

  it("admin excludes workspace role mutation keys and owner-only lifecycle keys", async () => {
    await seedSystemData(db);
    const found = await db
      .select()
      .from(roles)
      .where(
        and(
          eq(roles.key, "admin"),
          eq(roles.scope, "workspace"),
          eq(roles.isSystem, true),
        ),
      )
      .limit(1);
    const adminSet = new Set(found[0]?.permissions ?? []);
    const excluded = [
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

  it("seeds item permissions on only the approved system roles", async () => {
    await seedSystemData(db);
    const rows = await db.select().from(roles).where(eq(roles.isSystem, true));
    const byScopeKey = new Map(rows.map((r) => [`${r.scope}:${r.key}`, r]));
    const allItemKeys = [...ALL_ITEM_PERMISSION_KEYS].sort();

    expect(
      itemPermissionsOnly(byScopeKey.get("workspace:owner")?.permissions),
    ).toEqual(allItemKeys);
    expect(
      itemPermissionsOnly(byScopeKey.get("workspace:admin")?.permissions),
    ).toEqual(allItemKeys);
    expect(
      itemPermissionsOnly(
        byScopeKey.get("workspace:event_creator")?.permissions,
      ),
    ).toEqual([]);
    expect(
      itemPermissionsOnly(
        byScopeKey.get("workspace:guestlist_manager")?.permissions,
      ),
    ).toEqual([]);
    expect(
      itemPermissionsOnly(
        byScopeKey.get("workspace:checkin_staff")?.permissions,
      ),
    ).toEqual([]);
    expect(
      itemPermissionsOnly(byScopeKey.get("workspace:viewer")?.permissions),
    ).toEqual([]);

    expect(
      itemPermissionsOnly(byScopeKey.get("event:event_manager")?.permissions),
    ).toEqual(allItemKeys);
    // Event Guestlist Manager gets item.assign + item.approve but no
    // item-definition keys.
    expect(
      itemPermissionsOnly(
        byScopeKey.get("event:guestlist_manager")?.permissions,
      ),
    ).toEqual(["item.approve", "item.assign"]);
    // Check-in Staff gets item.view + item.issue + item.approve (0035 "Approve & issue").
    expect(
      itemPermissionsOnly(byScopeKey.get("event:checkin_staff")?.permissions),
    ).toEqual(["item.approve", "item.issue", "item.view"]);
    // Item Assigner gets item.assign + item.view, but NOT item.approve.
    expect(
      itemPermissionsOnly(byScopeKey.get("event:item_assigner")?.permissions),
    ).toEqual(["item.assign", "item.view"]);
    expect(byScopeKey.get("event:item_assigner")?.permissions).not.toContain(
      "item.approve",
    );
    expect(
      itemPermissionsOnly(byScopeKey.get("event:viewer")?.permissions),
    ).toEqual(["item.view"]);
  });

  it("seeds attendee permissions per the 0029 role matrix", async () => {
    await seedSystemData(db);
    const rows = await db.select().from(roles).where(eq(roles.isSystem, true));
    const byScopeKey = new Map(rows.map((r) => [`${r.scope}:${r.key}`, r]));
    const allAttendeeKeys = [...ALL_ATTENDEE_PERMISSION_KEYS].sort();

    expect(
      attendeePermissionsOnly(byScopeKey.get("workspace:owner")?.permissions),
    ).toEqual(allAttendeeKeys);
    expect(
      attendeePermissionsOnly(byScopeKey.get("workspace:admin")?.permissions),
    ).toEqual(allAttendeeKeys);
    expect(
      attendeePermissionsOnly(byScopeKey.get("workspace:viewer")?.permissions),
    ).toEqual([]);

    expect(
      attendeePermissionsOnly(
        byScopeKey.get("event:event_manager")?.permissions,
      ),
    ).toEqual(allAttendeeKeys);
    expect(
      attendeePermissionsOnly(
        byScopeKey.get("event:guestlist_manager")?.permissions,
      ),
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
    expect(
      attendeePermissionsOnly(byScopeKey.get("event:viewer")?.permissions),
    ).toEqual(
      [
        "attendee.view",
        "attendee.remarks.view",
        "attendee.related.view",
        "attendee.activity.view",
      ].sort(),
    );
    expect(
      attendeePermissionsOnly(
        byScopeKey.get("event:checkin_staff")?.permissions,
      ),
    ).toEqual(["attendee.view"]);
  });

  it("seeds checkin permissions per the 0035 role matrix", async () => {
    await seedSystemData(db);
    const rows = await db.select().from(roles).where(eq(roles.isSystem, true));
    const byScopeKey = new Map(rows.map((r) => [`${r.scope}:${r.key}`, r]));
    const allCheckinKeys = ["checkin.perform", "checkin.undo", "checkin.view"];

    // Owner/Admin hold all checkin keys through the full catalog.
    expect(
      checkinPermissionsOnly(byScopeKey.get("workspace:owner")?.permissions),
    ).toEqual(allCheckinKeys);
    expect(
      checkinPermissionsOnly(byScopeKey.get("workspace:admin")?.permissions),
    ).toEqual(allCheckinKeys);
    // Event Manager + Check-in Staff: all three checkin keys.
    expect(
      checkinPermissionsOnly(
        byScopeKey.get("event:event_manager")?.permissions,
      ),
    ).toEqual(allCheckinKeys);
    expect(
      checkinPermissionsOnly(
        byScopeKey.get("event:checkin_staff")?.permissions,
      ),
    ).toEqual(allCheckinKeys);
    // Viewer: checkin.view only.
    expect(
      checkinPermissionsOnly(byScopeKey.get("event:viewer")?.permissions),
    ).toEqual(["checkin.view"]);
    // Guestlist Manager + Item Assigner: none of the checkin keys.
    expect(
      checkinPermissionsOnly(
        byScopeKey.get("event:guestlist_manager")?.permissions,
      ),
    ).toEqual([]);
    expect(
      checkinPermissionsOnly(
        byScopeKey.get("event:item_assigner")?.permissions,
      ),
    ).toEqual([]);
  });

  it("re-running is a no-op (same row count, same permissions, same updatedAt)", async () => {
    await seedSystemData(db);
    const before = await db
      .select()
      .from(roles)
      .where(eq(roles.isSystem, true));

    await seedSystemData(db);
    const after = await db.select().from(roles).where(eq(roles.isSystem, true));

    expect(after.length).toBe(before.length);
    const byKey = new Map(before.map((r) => [`${r.scope}:${r.key}`, r]));
    for (const r of after) {
      const prev = byKey.get(`${r.scope}:${r.key}`);
      expect(prev).toBeDefined();
      expect(r.permissions).toEqual(prev?.permissions);
      expect(r.name).toBe(prev?.name);
      expect(r.description).toBe(prev?.description);
      expect(r.updatedAt?.toISOString()).toBe(prev?.updatedAt?.toISOString());
    }
  });

  it("repairs drift: re-seeding corrects a mutated permissions array", async () => {
    await seedSystemData(db);
    await db
      .update(roles)
      .set({ permissions: ["workspace.view", "event.create"] })
      .where(
        and(
          eq(roles.key, "viewer"),
          eq(roles.scope, "workspace"),
          eq(roles.isSystem, true),
        ),
      );

    await seedSystemData(db);
    const found = await db
      .select()
      .from(roles)
      .where(
        and(
          eq(roles.key, "viewer"),
          eq(roles.scope, "workspace"),
          eq(roles.isSystem, true),
        ),
      )
      .limit(1);
    expect(found[0]?.permissions).toEqual(
      SYSTEM_WORKSPACE_ROLES.find((role) => role.key === "viewer")?.permissions,
    );
  });

  it("repairs drift in event-role item permissions", async () => {
    await seedSystemData(db);
    await db
      .update(roles)
      .set({ permissions: ["event.view"] })
      .where(
        and(
          eq(roles.key, "event_manager"),
          eq(roles.scope, "event"),
          eq(roles.isSystem, true),
        ),
      );

    await seedSystemData(db);
    const found = await db
      .select()
      .from(roles)
      .where(
        and(
          eq(roles.key, "event_manager"),
          eq(roles.scope, "event"),
          eq(roles.isSystem, true),
        ),
      )
      .limit(1);
    expect(itemPermissionsOnly(found[0]?.permissions)).toEqual(
      [...ALL_ITEM_PERMISSION_KEYS].sort(),
    );
  });

  it("does not create duplicates after repeated runs", async () => {
    await seedSystemData(db);
    await seedSystemData(db);
    await seedSystemData(db);
    const rows = await db.select().from(roles).where(eq(roles.isSystem, true));
    expect(rows.length).toBe(11);
  });
});
