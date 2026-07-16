import { describe, expect, it } from "vitest";
import { makeTestDb, makeUpgradeTestDb, remigrateTestDb } from "@/test/sqlite";
import {
  loadAccountCache,
  loadWorkspacePermissions,
  saveAccountCache,
  saveWorkspacePermissions,
} from "./account-cache";
import { ensureAccountIsolation, wipeAllLocalData } from "./maintenance";
import {
  accountCache,
  assignedItems,
  attendeeCustomFieldValues,
  attendees,
  checkIns,
  items,
  outboxOperations,
  syncConflicts,
  workspaceCache,
} from "./schema";

const now = new Date("2026-07-11T10:00:00.000Z").toISOString();

const attendeeRow = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  accountId: "user-1",
  workspaceId: "ws-1",
  eventId: "ev-1",
  guestlistId: "gl-1",
  name: "Ada Lovelace",
  status: "APPROVED",
  searchText: "ada lovelace",
  localUpdatedAt: now,
  ...overrides,
});

const userFixture = {
  id: "user-1",
  email: "a@b.co",
  firstName: "Ada",
  lastName: "Lovelace",
  avatar: null,
} as never;

const membershipFixture = [
  {
    id: "mem-1",
    status: "ACTIVE",
    workspace: {
      id: "ws-1",
      name: "Main",
      slug: "main",
      deactivatedAt: null,
      eventCount: 3,
      logo: null,
    },
    role: { key: "owner", name: "Owner" },
  },
] as never;

const removedMembershipFixture = {
  id: "mem-2",
  status: "REMOVED",
  workspace: {
    id: "ws-2",
    name: "Former",
    slug: "former",
    deactivatedAt: null,
    eventCount: 0,
    logo: null,
  },
  role: { key: "owner", name: "Owner" },
} as never;

describe("migrations", () => {
  it("apply cleanly to a fresh database", () => {
    const db = makeTestDb();
    expect(db.select().from(attendees).all()).toEqual([]);
    expect(db.select().from(items).all()).toEqual([]);
  });

  it("re-running the migrator on an existing database is a no-op (restart)", () => {
    const db = makeTestDb();
    db.insert(attendees).values(attendeeRow("a-1")).run();
    remigrateTestDb(db);
    expect(db.select().from(attendees).all()).toHaveLength(1);
  });

  it("upgrades a populated 0001 database without losing rows", () => {
    // Seed SQL is pinned to the column set that existed at migration 0001:
    // assigned_items had no item_color/created_at/pending_op/deleted_locally
    // and the items table did not exist yet.
    const db = makeUpgradeTestDb([
      `INSERT INTO attendees (id, account_id, workspace_id, event_id, guestlist_id, name, status, search_text, local_updated_at)
       VALUES ('a-1', 'user-1', 'ws-1', 'ev-1', 'gl-1', 'Ada Lovelace', 'PENDING', 'ada lovelace', '${now}'),
              ('a-2', 'user-1', 'ws-1', 'ev-1', 'gl-1', 'Grace Hopper', 'APPROVED', 'grace hopper', '${now}')`,
      `INSERT INTO assigned_items (id, attendee_id, workspace_id, event_id, item_id, item_name, item_category, event_date_id, status, issued_at)
       VALUES ('u-1', 'a-1', 'ws-1', 'ev-1', 'item-1', 'Day pass', 'PASS', NULL, 'APPROVED', NULL),
              ('u-2', 'a-1', 'ws-1', 'ev-1', 'item-1', 'Day pass', 'PASS', NULL, 'APPROVED', '${now}')`,
      `INSERT INTO check_ins (id, attendee_id, workspace_id, event_id, event_date_id, checked_in_at)
       VALUES ('c-1', 'a-2', 'ws-1', 'ev-1', 'd-1', '${now}')`,
      `INSERT INTO outbox_operations (type, account_id, workspace_id, event_id, entity_local_id, payload_json, idempotency_key, operation_key, created_at)
       VALUES ('ATTENDEE_UPDATE', 'user-1', 'ws-1', 'ev-1', 'a-1', '{"name":"Ada L."}', 'k-1', 'ATTENDEE_UPDATE:a-1', '${now}')`,
      `INSERT INTO sync_conflicts (account_id, workspace_id, event_id, entity_local_id, fields_json, server_snapshot_json, local_snapshot_json, outbox_operation_ids_json, created_at)
       VALUES ('user-1', 'ws-1', 'ev-1', 'a-2', '["name"]', '{}', '{}', '[]', '${now}')`,
    ]);

    expect(db.select().from(attendees).all()).toHaveLength(2);
    expect(db.select().from(checkIns).all()).toHaveLength(1);
    expect(db.select().from(outboxOperations).all()).toHaveLength(1);
    expect(db.select().from(syncConflicts).all()).toHaveLength(1);

    const units = db.select().from(assignedItems).all();
    expect(units).toHaveLength(2);
    for (const unit of units) {
      expect(unit.itemColor).toBeNull();
      expect(unit.createdAt).toBe("");
      expect(unit.pendingOp).toBeNull();
      expect(unit.deletedLocally).toBe(0);
    }
    expect(units.find((unit) => unit.id === "u-2")?.issuedAt).toBe(now);

    // The upgrade created the catalog table ready for use.
    db.insert(items)
      .values({
        id: "item-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        name: "Day pass",
        category: "PASS",
        appliesToMode: "not_date_specific",
        assignmentScope: "ATTENDEES",
        status: "ACTIVE",
      })
      .run();
    expect(db.select().from(items).all()).toHaveLength(1);
  });
});

describe("schema constraints", () => {
  it("enforces a unique server id on attendees", () => {
    const db = makeTestDb();
    db.insert(attendees)
      .values(attendeeRow("a-1", { serverId: "srv-1" }))
      .run();
    expect(() =>
      db
        .insert(attendees)
        .values(attendeeRow("a-2", { serverId: "srv-1" }))
        .run(),
    ).toThrow();
  });

  it("allows one active check-in per attendee/date, '' sentinel included", () => {
    const db = makeTestDb();
    db.insert(attendees).values(attendeeRow("a-1")).run();
    const base = {
      attendeeId: "a-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      checkedInAt: now,
    };
    db.insert(checkIns)
      .values({ ...base, id: "c-1", eventDateId: "" })
      .run();
    expect(() =>
      db
        .insert(checkIns)
        .values({ ...base, id: "c-2", eventDateId: "" })
        .run(),
    ).toThrow();
    // A different date is independent.
    db.insert(checkIns)
      .values({ ...base, id: "c-3", eventDateId: "d1" })
      .run();
    expect(db.select().from(checkIns).all()).toHaveLength(2);
  });

  it("blocks duplicate ACTIVE outbox operation keys but allows re-queue after failure", () => {
    const db = makeTestDb();
    db.insert(attendees).values(attendeeRow("a-1")).run();
    const base = {
      type: "CHECK_IN" as const,
      accountId: "user-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      entityLocalId: "a-1",
      payloadJson: "{}",
      idempotencyKey: "k-1",
      operationKey: "CHECK_IN:a-1:",
      createdAt: now,
    };
    db.insert(outboxOperations)
      .values({ ...base, status: "pending" })
      .run();
    // Double-tap guard: same logical action while one is pending/inflight.
    expect(() =>
      db
        .insert(outboxOperations)
        .values({ ...base, idempotencyKey: "k-2", status: "pending" })
        .run(),
    ).toThrow();
    // After the first attempt fails permanently, a fresh action may queue.
    db.update(outboxOperations).set({ status: "failed" }).run();
    db.insert(outboxOperations)
      .values({ ...base, idempotencyKey: "k-3", status: "pending" })
      .run();
    expect(db.select().from(outboxOperations).all()).toHaveLength(2);
  });

  it("cascades attendee deletion to child, outbox, and conflict records", () => {
    const db = makeTestDb();
    db.insert(attendees).values(attendeeRow("a-1")).run();
    db.insert(checkIns)
      .values({
        id: "c-1",
        attendeeId: "a-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        checkedInAt: now,
      })
      .run();
    db.insert(attendeeCustomFieldValues)
      .values({
        attendeeId: "a-1",
        customFieldId: "field-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        valueJson: '"yes"',
      })
      .run();
    db.insert(syncConflicts)
      .values({
        accountId: "user-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        entityLocalId: "a-1",
        fieldsJson: '["name"]',
        serverSnapshotJson: "{}",
        localSnapshotJson: "{}",
        outboxOperationIdsJson: "[]",
        createdAt: now,
      })
      .run();
    db.insert(outboxOperations)
      .values({
        type: "CHECK_IN",
        accountId: "user-1",
        workspaceId: "ws-1",
        eventId: "ev-1",
        entityLocalId: "a-1",
        payloadJson: "{}",
        idempotencyKey: "k-1",
        operationKey: "CHECK_IN:a-1:",
        createdAt: now,
      })
      .run();

    db.delete(attendees).run();

    expect(db.select().from(checkIns).all()).toEqual([]);
    expect(db.select().from(attendeeCustomFieldValues).all()).toEqual([]);
    expect(db.select().from(outboxOperations).all()).toEqual([]);
    expect(db.select().from(syncConflicts).all()).toEqual([]);
  });
});

describe("account cache", () => {
  it("round-trips the bootstrap payload and workspace permissions", () => {
    const db = makeTestDb();
    saveAccountCache(db, { user: userFixture, memberships: membershipFixture });
    const cached = loadAccountCache(db, "user-1");
    expect(cached?.user).toEqual(userFixture);
    expect(cached?.memberships).toEqual(membershipFixture);

    saveWorkspacePermissions(db, "ws-1", ["attendee.view", "checkin.perform"]);
    expect(loadWorkspacePermissions(db, "ws-1")).toEqual([
      "attendee.view",
      "checkin.perform",
    ]);
    expect(loadWorkspacePermissions(db, "ws-unknown")).toEqual([]);
  });

  it("keeps removed memberships in the cache but not in workspace_cache, and still evicts their data", () => {
    const db = makeTestDb();
    // First bootstrap: ws-2 was still active — its data is cached locally.
    saveAccountCache(db, {
      user: userFixture,
      memberships: [
        ...(membershipFixture as unknown as unknown[]),
        {
          ...(removedMembershipFixture as unknown as Record<string, unknown>),
          status: "ACTIVE",
        },
      ] as never,
    });
    expect(db.select().from(workspaceCache).all()).toHaveLength(2);

    // Next bootstrap: the membership comes back REMOVED. The row stays in
    // membershipsJson for the workspace list, but its local data is evicted
    // and it no longer occupies workspace_cache.
    saveAccountCache(db, {
      user: userFixture,
      memberships: [
        ...(membershipFixture as unknown as unknown[]),
        removedMembershipFixture,
      ] as never,
    });
    const cached = loadAccountCache(db, "user-1");
    expect(cached?.memberships).toHaveLength(2);
    const workspaceRows = db.select().from(workspaceCache).all();
    expect(workspaceRows).toHaveLength(1);
    expect(workspaceRows[0]?.workspaceId).toBe("ws-1");
  });

  it("quarantines corrupt account and permission cache data", () => {
    const db = makeTestDb();
    saveAccountCache(db, { user: userFixture, memberships: membershipFixture });
    db.update(accountCache).set({ userJson: "{invalid" }).run();
    expect(loadAccountCache(db, "user-1")).toBeNull();
    expect(db.select().from(accountCache).all()).toEqual([]);

    db.update(workspaceCache)
      .set({ permissionsJson: '{"not":"an array"}' })
      .run();
    expect(loadWorkspacePermissions(db, "ws-1")).toEqual([]);
    expect(db.select().from(workspaceCache).all()[0]?.permissionsJson).toBe(
      "[]",
    );
  });
});

describe("account isolation", () => {
  it("keeps data for the same user and wipes it for a different user", () => {
    const db = makeTestDb();
    expect(ensureAccountIsolation(db, "user-1")).toBe(false);
    db.insert(attendees).values(attendeeRow("a-1")).run();
    saveAccountCache(db, { user: userFixture, memberships: membershipFixture });

    // Same user again: nothing is lost.
    expect(ensureAccountIsolation(db, "user-1")).toBe(false);
    expect(db.select().from(attendees).all()).toHaveLength(1);

    // Different user: everything account-scoped is gone.
    expect(ensureAccountIsolation(db, "user-2")).toBe(true);
    expect(db.select().from(attendees).all()).toEqual([]);
    expect(loadAccountCache(db, "user-2")).toBeNull();
  });

  it("wipes a previous account before offline cache hydration", () => {
    const db = makeTestDb();
    ensureAccountIsolation(db, "user-1");
    saveAccountCache(db, { user: userFixture, memberships: membershipFixture });
    db.insert(attendees).values(attendeeRow("a-1")).run();

    expect(loadAccountCache(db, "user-2")).toBeNull();
    expect(db.select().from(accountCache).all()).toEqual([]);
    expect(db.select().from(attendees).all()).toEqual([]);
  });

  it("wipeAllLocalData clears operational tables", () => {
    const db = makeTestDb();
    db.insert(attendees).values(attendeeRow("a-1")).run();
    wipeAllLocalData(db);
    expect(db.select().from(attendees).all()).toEqual([]);
  });
});
