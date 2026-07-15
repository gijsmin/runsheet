import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { assignedItems, attendees, checkIns } from "@/db/schema";
import {
  parseConflictRecord,
  unresolvedConflictForEntity,
} from "@/sync/conflict-repository";
import { makeTestDb } from "@/test/sqlite";
import type { SyncAttendeeNode } from "../attendee.types";
import { resolveConflictTakeServer } from "./attendee-conflict-actions";
import {
  applyPulledAttendees,
  countAttendeesForEvent,
  getAttendeeDetail,
  sweepAbsentAttendees,
} from "./attendee-repository";

const node = (
  id: string,
  overrides: Partial<SyncAttendeeNode> = {},
): SyncAttendeeNode => ({
  id,
  version: 1,
  deletedAt: null,
  displayNumber: 7,
  displayId: "VIP-7",
  name: "Ada Lovelace",
  email: "ada@example.com",
  status: "APPROVED",
  source: "INTERNAL",
  createdAt: "2026-07-01T09:00:00.000Z",
  updatedAt: "2026-07-01T09:00:00.000Z",
  guestlist: { id: "gl-1" },
  eventDates: [{ id: "d-1" }],
  customFieldValues: [{ customField: { id: "cf-1" }, value: "Stage crew" }],
  assignedItems: [
    {
      id: `ai-${id}`,
      status: "APPROVED",
      issuedAt: null,
      createdAt: "2026-07-01T09:00:00.000Z",
      eventDate: { id: "d-1" },
      item: {
        id: "item-1",
        name: "Wristband",
        category: "ACCESS",
        color: null,
      },
    },
  ],
  checkIns: [
    {
      id: `checkin-${id}`,
      checkedInAt: "2026-07-01T10:00:00.000Z",
      eventDate: { id: "d-1" },
      checkedInBy: { firstName: "Door", lastName: "Staff" },
    },
  ],
  ...overrides,
});

const scope = (generation: number) => ({
  accountId: "user-1",
  workspaceId: "ws-1",
  eventId: "ev-1",
  syncGeneration: generation,
  guestlistNamesById: new Map([["gl-1", "VIP"]]),
});

describe("applyPulledAttendees", () => {
  it("inserts new rows with children and searchable text", () => {
    const db = makeTestDb();
    applyPulledAttendees(db, scope(1), [node("srv-1")]);

    const detail = getAttendeeDetail(db, "srv-1", scope(1));
    expect(detail?.serverId).toBe("srv-1");
    expect(detail?.displayId).toBe("VIP-7");
    expect(detail?.customFieldValues.get("cf-1")).toBe("Stage crew");
    expect(detail?.assignedItems).toHaveLength(1);
    expect(detail?.activeCheckIns).toEqual([
      expect.objectContaining({
        id: "checkin-srv-1",
        eventDateId: "d-1",
        checkedInByName: "Door Staff",
        pending: false,
      }),
    ]);

    const rows = db.select().from(attendees).all();
    expect(rows[0]?.searchText).toContain("ada");
    expect(rows[0]?.searchText).toContain("vip-7");
    expect(rows[0]?.searchText).toContain("vip");
  });

  it("rejects attendee detail reads outside the active scope", () => {
    const db = makeTestDb();
    applyPulledAttendees(db, scope(1), [node("srv-1")]);

    expect(
      getAttendeeDetail(db, "srv-1", {
        accountId: "user-other",
        workspaceId: "ws-1",
        eventId: "ev-1",
      }),
    ).toBeNull();
    expect(
      getAttendeeDetail(db, "srv-1", {
        accountId: "user-1",
        workspaceId: "ws-other",
        eventId: "ev-1",
      }),
    ).toBeNull();
    expect(
      getAttendeeDetail(db, "srv-1", {
        accountId: "user-1",
        workspaceId: "ws-1",
        eventId: "ev-other",
      }),
    ).toBeNull();
  });

  it("updates existing clean rows and replaces child rows", () => {
    const db = makeTestDb();
    applyPulledAttendees(db, scope(1), [node("srv-1")]);
    applyPulledAttendees(db, scope(2), [
      node("srv-1", {
        name: "Ada L.",
        version: 3,
        checkIns: [],
        assignedItems: [],
      }),
    ]);

    const detail = getAttendeeDetail(db, "srv-1", scope(1));
    expect(detail?.name).toBe("Ada L.");
    expect(detail?.serverVersion).toBe(3);
    expect(detail?.activeCheckIns).toEqual([]);
    expect(detail?.assignedItems).toEqual([]);
  });

  it("never overwrites rows with pending local work but keeps them in generation", () => {
    const db = makeTestDb();
    applyPulledAttendees(db, scope(1), [node("srv-1")]);
    db.update(attendees)
      .set({ syncStatus: "pending", name: "Local Edit" })
      .run();

    applyPulledAttendees(db, scope(2), [
      node("srv-1", { name: "Server Name" }),
    ]);

    const detail = getAttendeeDetail(db, "srv-1", scope(1));
    expect(detail?.name).toBe("Local Edit");

    // Generation was bumped, so the sweep must not delete the dirty row.
    sweepAbsentAttendees(db, { eventId: "ev-1", syncGeneration: 2 });
    expect(getAttendeeDetail(db, "srv-1", scope(1))).not.toBeNull();
  });

  it("removes clean rows for tombstones", () => {
    const db = makeTestDb();
    applyPulledAttendees(db, scope(1), [node("srv-1")]);
    applyPulledAttendees(db, scope(2), [
      node("srv-1", { deletedAt: "2026-07-02T00:00:00.000Z" }),
    ]);
    expect(getAttendeeDetail(db, "srv-1", scope(1))).toBeNull();
    expect(db.select().from(checkIns).all()).toEqual([]);
    expect(db.select().from(assignedItems).all()).toEqual([]);
  });
});

describe("sweepAbsentAttendees", () => {
  it("deletes clean vanished rows and flags dirty ones", () => {
    const db = makeTestDb();
    applyPulledAttendees(db, scope(1), [node("srv-1"), node("srv-2")]);
    db.update(attendees)
      .set({ syncStatus: "pending" })
      .where(eq(attendees.id, "srv-2"))
      .run();

    // A generation-2 pull returned neither row.
    sweepAbsentAttendees(db, { eventId: "ev-1", syncGeneration: 2 });

    // Clean row: removed with its children.
    expect(getAttendeeDetail(db, "srv-1", scope(1))).toBeNull();
    // Dirty row: kept and flagged for conflict review.
    const dirty = getAttendeeDetail(db, "srv-2", scope(1));
    expect(dirty).not.toBeNull();
    expect(dirty?.deletedRemotely).toBe(true);
    expect(dirty?.syncStatus).toBe("conflict");
    const conflict = unresolvedConflictForEntity(db, "srv-2");
    expect(conflict).not.toBeNull();
    if (!conflict) throw new Error("expected deletion conflict");
    expect(parseConflictRecord(conflict)).toMatchObject({
      fields: ["__deleted__"],
      serverSnapshot: { deleted: true },
    });

    resolveConflictTakeServer(db, conflict);
    expect(getAttendeeDetail(db, "srv-2", scope(1))).toBeNull();
  });
});

describe("countAttendeesForEvent", () => {
  it("counts non-deleted rows in scope", () => {
    const db = makeTestDb();
    applyPulledAttendees(db, scope(1), [node("srv-1"), node("srv-2")]);
    expect(countAttendeesForEvent(db, "ev-1")).toBe(2);
    expect(countAttendeesForEvent(db, "ev-other")).toBe(0);
  });
});
