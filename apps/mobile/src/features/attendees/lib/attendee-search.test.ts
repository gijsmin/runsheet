import { describe, expect, it } from "vitest";
import { attendees, checkIns } from "@/db/schema";
import { makeTestDb } from "@/test/sqlite";
import {
  countAttendees,
  countCheckInStats,
  countCheckInsByDate,
  listAttendees,
} from "../repositories/attendee-repository";
import { escapeLikePattern } from "./attendee-search";

const now = "2026-07-11T10:00:00.000Z";

const seedAttendee = (
  db: ReturnType<typeof makeTestDb>,
  id: string,
  overrides: Partial<typeof attendees.$inferInsert> = {},
) => {
  db.insert(attendees)
    .values({
      id,
      accountId: "user-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      guestlistId: "gl-1",
      name: `Name ${id}`,
      status: "APPROVED",
      searchText: `name ${id}`.toLowerCase(),
      localUpdatedAt: now,
      ...overrides,
    })
    .run();
};

const seedCheckIn = (
  db: ReturnType<typeof makeTestDb>,
  id: string,
  attendeeId: string,
  eventDateId: string,
  overrides: Partial<typeof checkIns.$inferInsert> = {},
) => {
  db.insert(checkIns)
    .values({
      id,
      attendeeId,
      workspaceId: "ws-1",
      eventId: "ev-1",
      eventDateId,
      checkedInAt: now,
      ...overrides,
    })
    .run();
};

const base = {
  workspaceId: "ws-1",
  eventId: "ev-1",
  selectedDateId: null,
} as const;

describe("escapeLikePattern", () => {
  it("escapes SQL LIKE wildcards", () => {
    expect(escapeLikePattern("100%_a\\b")).toBe("100\\%\\_a\\\\b");
  });
});

describe("listAttendees filtering", () => {
  it("always scopes to workspace and event", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1");
    seedAttendee(db, "other-ws", { workspaceId: "ws-2" });
    seedAttendee(db, "other-ev", { eventId: "ev-2" });

    const rows = listAttendees(db, base);
    expect(rows.map((row) => row.localId)).toEqual(["a-1"]);
  });

  it("searches case-insensitively with literal wildcard handling", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", {
      name: "Ada Lovelace",
      searchText: "ada lovelace vip-12 crew",
    });
    seedAttendee(db, "a-2", {
      name: "Grace Hopper",
      searchText: "grace hopper ga-7 100% legit",
    });

    expect(
      listAttendees(db, { ...base, search: "ADA" }).map((row) => row.localId),
    ).toEqual(["a-1"]);
    expect(
      listAttendees(db, { ...base, search: "vip-12" }).map(
        (row) => row.localId,
      ),
    ).toEqual(["a-1"]);
    // "%" must match literally, not as a wildcard.
    expect(
      listAttendees(db, { ...base, search: "100%" }).map((row) => row.localId),
    ).toEqual(["a-2"]);
    expect(listAttendees(db, { ...base, search: "100ersatz" })).toEqual([]);
  });

  it("filters by guestlists (multi) and status", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { guestlistId: "gl-1", status: "APPROVED" });
    seedAttendee(db, "a-2", { guestlistId: "gl-2", status: "PENDING" });
    seedAttendee(db, "a-3", { guestlistId: "gl-3", status: "APPROVED" });

    expect(
      listAttendees(db, { ...base, guestlistIds: ["gl-2"] }).map(
        (row) => row.localId,
      ),
    ).toEqual(["a-2"]);
    expect(
      listAttendees(db, { ...base, guestlistIds: ["gl-1", "gl-3"] })
        .map((row) => row.localId)
        .sort(),
    ).toEqual(["a-1", "a-3"]);
    expect(
      listAttendees(db, { ...base, status: "PENDING" }).map(
        (row) => row.localId,
      ),
    ).toEqual(["a-2"]);
  });

  it("scopes the check-in column and filters to the selected date", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { eventDateIdsJson: '["d1","d2"]' });
    seedAttendee(db, "a-2", { eventDateIdsJson: '["d1"]' });
    seedAttendee(db, "a-3", { eventDateIdsJson: '["d2"]' });
    seedCheckIn(db, "c-1", "a-1", "d1", { pending: 1 });
    seedCheckIn(db, "c-2", "a-3", "d2");

    const onD1 = listAttendees(db, { ...base, selectedDateId: "d1" });
    const rowA1 = onD1.find((row) => row.localId === "a-1");
    expect(rowA1?.checkedInAt).toBe(now);
    expect(rowA1?.checkInPending).toBe(true);
    expect(rowA1?.attendsSelectedDate).toBe(true);
    const rowA3 = onD1.find((row) => row.localId === "a-3");
    expect(rowA3?.checkedInAt).toBeNull();
    expect(rowA3?.attendsSelectedDate).toBe(false);

    expect(
      listAttendees(db, {
        ...base,
        selectedDateId: "d1",
        checkedIn: true,
      }).map((row) => row.localId),
    ).toEqual(["a-1"]);
    // "To go" = attends d1 and not checked in on d1 — a-3 attends d2 only.
    expect(
      listAttendees(db, {
        ...base,
        selectedDateId: "d1",
        checkedIn: false,
      }).map((row) => row.localId),
    ).toEqual(["a-2"]);
  });

  it("treats the zero-date sentinel as everyone attending", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1");
    seedCheckIn(db, "c-1", "a-1", "");
    expect(
      listAttendees(db, { ...base, checkedIn: true }).map((row) => row.localId),
    ).toEqual(["a-1"]);
    const [row] = listAttendees(db, base);
    expect(row?.attendsSelectedDate).toBe(true);
  });

  it("hides remotely-deleted rows", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { deletedRemotely: 1 });
    expect(listAttendees(db, base)).toEqual([]);
  });

  it("surfaces needs-attention rows, including remotely-deleted ones", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { syncStatus: "synced" });
    seedAttendee(db, "a-2", { syncStatus: "pending" });
    seedAttendee(db, "a-3", { syncStatus: "failed" });
    seedAttendee(db, "a-4", { deletedRemotely: 1, syncStatus: "conflict" });

    expect(
      listAttendees(db, { ...base, needsAttentionOnly: true })
        .map((row) => row.localId)
        .sort(),
    ).toEqual(["a-3", "a-4"]);
  });
});

describe("count queries", () => {
  it("countAttendees matches the staged filter", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { status: "APPROVED" });
    seedAttendee(db, "a-2", { status: "PENDING" });
    expect(countAttendees(db, base)).toBe(2);
    expect(countAttendees(db, { ...base, status: "PENDING" })).toBe(1);
  });

  it("countCheckInStats reports the selected date's progress", () => {
    const db = makeTestDb();
    // Approved, attends d1, checked in.
    seedAttendee(db, "a-1", { eventDateIdsJson: '["d1"]' });
    seedCheckIn(db, "c-1", "a-1", "d1");
    // Approved, attends d1, still to go.
    seedAttendee(db, "a-2", { eventDateIdsJson: '["d1"]' });
    // Pending, attends d1 — not remaining (needs approval first).
    seedAttendee(db, "a-3", { eventDateIdsJson: '["d1"]', status: "PENDING" });
    // Approved but attends d2 only — not remaining on d1.
    seedAttendee(db, "a-4", { eventDateIdsJson: '["d2"]' });

    expect(
      countCheckInStats(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        selectedDateId: "d1",
      }),
    ).toEqual({ checkedIn: 1, remaining: 1 });
  });

  it("countCheckInsByDate groups per event date", () => {
    const db = makeTestDb();
    seedAttendee(db, "a-1", { eventDateIdsJson: '["d1","d2"]' });
    seedAttendee(db, "a-2", { eventDateIdsJson: '["d1"]' });
    seedCheckIn(db, "c-1", "a-1", "d1");
    seedCheckIn(db, "c-2", "a-2", "d1");
    seedCheckIn(db, "c-3", "a-1", "d2");

    const counts = countCheckInsByDate(db, {
      workspaceId: "ws-1",
      eventId: "ev-1",
    });
    expect(counts.get("d1")).toBe(2);
    expect(counts.get("d2")).toBe(1);
  });
});
