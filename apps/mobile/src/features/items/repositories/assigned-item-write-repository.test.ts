import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { assignedItems, attendees, outboxOperations } from "@/db/schema";
import type { ItemAssignPayload, ItemUnitsPayload } from "@/sync/outbox-types";
import { makeTestDb } from "@/test/sqlite";
import { groupAssignedUnits } from "../lib/item-grouping";
import { listAssignedUnits } from "./assigned-item-repository";
import {
  applyUnitOperationLocal,
  assignItemLocal,
  cancelUnsentAssignLocal,
} from "./assigned-item-write-repository";

vi.stubGlobal("__DEV__", false);

const scope = { accountId: "user-1", workspaceId: "ws-1", eventId: "ev-1" };
const item = {
  id: "item-1",
  name: "Drink tokens",
  category: "VOUCHER",
  color: null,
};

const seedAttendee = (db: ReturnType<typeof makeTestDb>) => {
  db.insert(attendees)
    .values({
      id: "srv-1",
      serverId: "srv-1",
      ...scope,
      guestlistId: "gl-1",
      name: "Ada",
      email: null,
      status: "APPROVED",
      searchText: "ada",
      serverVersion: 1,
      localUpdatedAt: "2026-07-01T00:00:00.000Z",
    })
    .run();
};

const operations = (db: ReturnType<typeof makeTestDb>) =>
  db.select().from(outboxOperations).all();

const payloadOf = <T>(db: ReturnType<typeof makeTestDb>, index = 0): T => {
  const row = operations(db)[index];
  if (!row) throw new Error("expected an operation");
  return JSON.parse(row.payloadJson) as T;
};

const assign = (
  db: ReturnType<typeof makeTestDb>,
  unitLocalIds: readonly string[],
  key = "idem-1",
) =>
  assignItemLocal(db, {
    attendeeLocalId: "srv-1",
    item,
    eventDateId: null,
    quantity: unitLocalIds.length,
    approvalIntent: null,
    optimisticStatus: "APPROVED",
    unitLocalIds,
    idempotencyKey: key,
  });

let db: ReturnType<typeof makeTestDb>;
beforeEach(() => {
  db = makeTestDb();
  seedAttendee(db);
});

describe("assignItemLocal", () => {
  it("materializes one row per unit and marks the attendee unsent", () => {
    assign(db, ["u-1", "u-2"]);

    const units = listAssignedUnits(db, "srv-1", scope);
    expect(units).toHaveLength(2);
    expect(units[0]).toMatchObject({ pendingOp: "assign", status: "APPROVED" });
    expect(
      listAssignedUnits(db, "srv-1", {
        workspaceId: "ws-other",
        eventId: scope.eventId,
      }),
    ).toEqual([]);
    expect(operations(db)).toEqual([
      expect.objectContaining({ type: "ITEM_ASSIGN", status: "pending" }),
    ]);
    expect(
      db.select().from(attendees).where(eq(attendees.id, "srv-1")).all()[0]
        ?.syncStatus,
    ).toBe("pending");
  });

  it("merges a second assign of the same row into the unsent one", () => {
    // Adding two then one more is one assignment of three — the operator should
    // not pay three round trips for changing their mind.
    assign(db, ["u-1", "u-2"], "idem-1");
    assign(db, ["u-3"], "idem-2");

    expect(operations(db)).toHaveLength(1);
    expect(payloadOf<ItemAssignPayload>(db)).toMatchObject({
      quantity: 3,
      unitLocalIds: ["u-1", "u-2", "u-3"],
    });
    // The payload changed, so the operation id must too, or the server rejects
    // the replay as a mismatch.
    expect(operations(db)[0]?.idempotencyKey).toBe("idem-2");
    expect(listAssignedUnits(db, "srv-1", scope)).toHaveLength(3);
  });

  it("queues behind an assign that has already been attempted", () => {
    assign(db, ["u-1"], "idem-1");
    db.update(outboxOperations)
      .set({ attemptCount: 1, lastAttemptAt: "2026-07-01T00:00:00.000Z" })
      .run();

    assign(db, ["u-2"], "idem-2");
    const rows = operations(db);
    expect(rows).toHaveLength(2);
    // The frozen operation keeps the plain key; the new one is disambiguated so
    // the one-active-operation-per-key index still holds.
    expect(rows[1]?.operationKey).toContain("#idem-2");
  });
});

describe("cancelUnsentAssignLocal", () => {
  it("shrinks the queued assign instead of removing rows the server never got", () => {
    assign(db, ["u-1", "u-2", "u-3"]);

    cancelUnsentAssignLocal(db, {
      attendeeLocalId: "srv-1",
      itemId: item.id,
      eventDateId: null,
      unitLocalIds: ["u-3"],
    });

    expect(listAssignedUnits(db, "srv-1", scope)).toHaveLength(2);
    expect(payloadOf<ItemAssignPayload>(db)).toMatchObject({
      quantity: 2,
      unitLocalIds: ["u-1", "u-2"],
    });
  });

  it("drops the operation entirely when nothing is left to assign", () => {
    assign(db, ["u-1"]);
    cancelUnsentAssignLocal(db, {
      attendeeLocalId: "srv-1",
      itemId: item.id,
      eventDateId: null,
      unitLocalIds: ["u-1"],
    });

    expect(listAssignedUnits(db, "srv-1", scope)).toEqual([]);
    // The operator added an item and changed their mind; the server never hears.
    expect(operations(db)).toEqual([]);
    expect(
      db.select().from(attendees).where(eq(attendees.id, "srv-1")).all()[0]
        ?.syncStatus,
    ).toBe("synced");
  });

  it("does not rewrite or delete an assign after delivery was attempted", () => {
    assign(db, ["u-1"]);
    db.update(outboxOperations)
      .set({ attemptCount: 1, lastAttemptAt: "2026-07-01T00:00:00.000Z" })
      .run();

    cancelUnsentAssignLocal(db, {
      attendeeLocalId: "srv-1",
      itemId: item.id,
      eventDateId: null,
      unitLocalIds: ["u-1"],
    });

    expect(listAssignedUnits(db, "srv-1", scope)).toHaveLength(1);
    expect(payloadOf<ItemAssignPayload>(db)).toMatchObject({
      quantity: 1,
      unitLocalIds: ["u-1"],
    });
  });
});

describe("applyUnitOperationLocal", () => {
  const seedServerUnits = () => {
    db.insert(assignedItems)
      .values(
        ["a", "b", "c"].map((id, index) => ({
          id,
          attendeeId: "srv-1",
          workspaceId: scope.workspaceId,
          eventId: scope.eventId,
          itemId: item.id,
          itemName: item.name,
          itemCategory: item.category,
          itemColor: null,
          eventDateId: null,
          status: "APPROVED",
          issuedAt: null,
          createdAt: `2026-07-01T1${index}:00:00.000Z`,
          pendingOp: null,
          deletedLocally: 0,
        })),
      )
      .run();
  };

  it("flips the units immediately and queues one operation", () => {
    seedServerUnits();
    applyUnitOperationLocal(db, "ITEM_ISSUE", {
      attendeeLocalId: "srv-1",
      itemId: item.id,
      eventDateId: null,
      unitIds: ["a"],
      idempotencyKey: "idem-1",
    });

    const [group] = groupAssignedUnits(listAssignedUnits(db, "srv-1", scope));
    expect(group?.issued).toBe(1);
    expect(operations(db)).toEqual([
      expect.objectContaining({ type: "ITEM_ISSUE" }),
    ]);
  });

  it("collapses a burst of taps on one row into a single send", () => {
    seedServerUnits();
    for (const [index, unitId] of ["a", "b", "c"].entries()) {
      applyUnitOperationLocal(db, "ITEM_ISSUE", {
        attendeeLocalId: "srv-1",
        itemId: item.id,
        eventDateId: null,
        unitIds: [unitId],
        idempotencyKey: `idem-${index}`,
      });
    }

    expect(operations(db)).toHaveLength(1);
    expect(payloadOf<ItemUnitsPayload>(db).unitIds).toEqual(["a", "b", "c"]);
  });

  it("hides a removed unit at once, keeping the row until the server confirms", () => {
    seedServerUnits();
    applyUnitOperationLocal(db, "ITEM_REMOVE", {
      attendeeLocalId: "srv-1",
      itemId: item.id,
      eventDateId: null,
      unitIds: ["c"],
      idempotencyKey: "idem-1",
    });

    expect(
      listAssignedUnits(db, "srv-1", scope).map((unit) => unit.id),
    ).toEqual(["a", "b"]);
    // The row survives so the operation can still be retried or discarded.
    expect(
      db.select().from(assignedItems).where(eq(assignedItems.id, "c")).all()[0],
    ).toMatchObject({ deletedLocally: 1, pendingOp: "remove" });
  });

  it("revokes units optimistically and coalesces a burst into one send", () => {
    seedServerUnits();
    for (const [index, unitId] of ["a", "b"].entries()) {
      applyUnitOperationLocal(db, "ITEM_REVOKE", {
        attendeeLocalId: "srv-1",
        itemId: item.id,
        eventDateId: null,
        unitIds: [unitId],
        idempotencyKey: `idem-${index}`,
      });
    }

    expect(
      db.select().from(assignedItems).where(eq(assignedItems.id, "a")).all()[0],
    ).toMatchObject({ status: "REVOKED", pendingOp: "revoke" });
    expect(operations(db)).toEqual([
      expect.objectContaining({ type: "ITEM_REVOKE" }),
    ]);
    expect(payloadOf<ItemUnitsPayload>(db).unitIds).toEqual(["a", "b"]);
  });

  it("queues approve ahead of issue so the composition reaches the server in order", () => {
    // Approve & issue is two back-to-back operations; FIFO is what makes the
    // server approve the units before it is asked to issue them.
    seedServerUnits();
    applyUnitOperationLocal(db, "ITEM_APPROVE", {
      attendeeLocalId: "srv-1",
      itemId: item.id,
      eventDateId: null,
      unitIds: ["a", "b"],
      idempotencyKey: "idem-approve",
    });
    applyUnitOperationLocal(db, "ITEM_ISSUE", {
      attendeeLocalId: "srv-1",
      itemId: item.id,
      eventDateId: null,
      unitIds: ["a", "b"],
      idempotencyKey: "idem-issue",
    });

    expect(operations(db).map((row) => row.type)).toEqual([
      "ITEM_APPROVE",
      "ITEM_ISSUE",
    ]);
    expect(payloadOf<ItemUnitsPayload>(db, 0).unitIds).toEqual(["a", "b"]);
    expect(payloadOf<ItemUnitsPayload>(db, 1).unitIds).toEqual(["a", "b"]);
    // Distinct types never merge into one another.
    expect(operations(db)[1]?.idempotencyKey).toBe("idem-issue");
  });
});
