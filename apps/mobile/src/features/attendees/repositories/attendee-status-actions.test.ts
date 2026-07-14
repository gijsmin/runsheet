import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { attendees, guestlists, outboxOperations } from "@/db/schema";
import { makeTestDb } from "@/test/sqlite";
import type { SyncAttendeeNode } from "../attendee.types";
import { applyPulledAttendees, getAttendeeDetail } from "./attendee-repository";
import { setAttendeeStatusLocal } from "./attendee-write-repository";

const scope = (generation: number) => ({
  accountId: "user-1",
  workspaceId: "ws-1",
  eventId: "ev-1",
  syncGeneration: generation,
  guestlistNamesById: new Map([["gl-1", "VIP"]]),
});

const node = (overrides: Partial<SyncAttendeeNode> = {}): SyncAttendeeNode => ({
  id: "srv-1",
  version: 1,
  deletedAt: null,
  displayNumber: 1,
  displayId: "VIP-1",
  name: "Ada",
  email: null,
  status: "PENDING",
  source: "INTERNAL",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-07-01T00:00:00.000Z",
  guestlist: { id: "gl-1" },
  eventDates: [],
  customFieldValues: [],
  assignedItems: [],
  checkIns: [],
  ...overrides,
});

const setup = () => {
  const db = makeTestDb();
  db.insert(guestlists)
    .values({
      id: "gl-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      name: "VIP",
      slug: "vip",
      codePrefix: "VIP",
      status: "ACTIVE",
    })
    .run();
  applyPulledAttendees(db, scope(1), [node()]);
  return db;
};

describe("setAttendeeStatusLocal", () => {
  it("flips status optimistically and queues one idempotent op", () => {
    const db = setup();
    expect(
      setAttendeeStatusLocal(db, {
        localId: "srv-1",
        decision: "approve",
        idempotencyKey: "idem-1",
      }),
    ).toBe("applied");

    expect(getAttendeeDetail(db, "srv-1")?.status).toBe("APPROVED");
    const ops = db.select().from(outboxOperations).all();
    expect(ops.map((op) => op.type)).toEqual(["ATTENDEE_APPROVE"]);
    expect(db.select().from(attendees).all()[0]?.syncStatus).toBe("pending");
  });

  it("supersedes a still-pending opposite decision", () => {
    const db = setup();
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      idempotencyKey: "idem-1",
    });
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "decline",
      idempotencyKey: "idem-2",
    });
    expect(getAttendeeDetail(db, "srv-1")?.status).toBe("DECLINED");
    const ops = db.select().from(outboxOperations).all();
    expect(ops.map((op) => op.type)).toEqual(["ATTENDEE_DECLINE"]);
  });

  it("no-ops when already at the target status", () => {
    const db = setup();
    db.update(attendees)
      .set({ status: "APPROVED" })
      .where(eq(attendees.id, "srv-1"))
      .run();
    expect(
      setAttendeeStatusLocal(db, {
        localId: "srv-1",
        decision: "approve",
        idempotencyKey: "idem-1",
      }),
    ).toBe("no-change");
    expect(db.select().from(outboxOperations).all()).toEqual([]);
  });

  it("keeps the optimistic status when a pull arrives before the ack", () => {
    const db = setup();
    setAttendeeStatusLocal(db, {
      localId: "srv-1",
      decision: "approve",
      idempotencyKey: "idem-1",
    });
    // Server still reports PENDING (decision not yet processed).
    applyPulledAttendees(db, scope(2), [
      node({ status: "PENDING", version: 2 }),
    ]);
    expect(getAttendeeDetail(db, "srv-1")?.status).toBe("APPROVED");
  });
});
