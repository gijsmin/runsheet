import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { attendees, guestlists } from "@/db/schema";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import {
  applyPulledAttendees,
  listAttendees,
} from "@/features/attendees/repositories/attendee-repository";
import { makeTestDb } from "@/test/sqlite";

const FIXTURE_SIZE = 5_000;
const QUERY_P95_LIMIT_MS = 50;
const PAGE_MERGE_P95_LIMIT_MS = 250;

const percentile95 = (durations: readonly number[]): number => {
  const sorted = [...durations].sort((a, b) => a - b);
  return (
    sorted[Math.ceil(sorted.length * 0.95) - 1] ?? Number.POSITIVE_INFINITY
  );
};

const seedFixture = () => {
  const db = makeTestDb();
  db.insert(guestlists)
    .values({
      id: "gl-1",
      workspaceId: "ws-1",
      eventId: "ev-1",
      name: "General",
      slug: "general",
      codePrefix: "GEN",
      status: "ACTIVE",
    })
    .run();

  const now = "2026-07-01T00:00:00.000Z";
  const rows = Array.from({ length: FIXTURE_SIZE }, (_, index) => ({
    id: `local-${index.toString().padStart(4, "0")}`,
    serverId: `server-${index.toString().padStart(4, "0")}`,
    accountId: "user-1",
    workspaceId: "ws-1",
    eventId: "ev-1",
    guestlistId: "gl-1",
    displayNumber: index + 1,
    displayId: `GEN-${index + 1}`,
    name: `Attendee ${index.toString().padStart(4, "0")}`,
    email: `attendee${index}@example.test`,
    status: "APPROVED",
    searchText: `attendee ${index} attendee${index}@example.test gen-${index + 1} general`,
    serverVersion: 1,
    serverUpdatedAt: now,
    serverCreatedAt: now,
    localUpdatedAt: now,
  }));

  db.transaction((tx) => {
    for (let offset = 0; offset < rows.length; offset += 50) {
      tx.insert(attendees)
        .values(rows.slice(offset, offset + 50))
        .run();
    }
  });
  return db;
};

const pageNode = (index: number, version: number): SyncAttendeeNode => ({
  id: `server-${index.toString().padStart(4, "0")}`,
  version,
  deletedAt: null,
  displayNumber: index + 1,
  displayId: `GEN-${index + 1}`,
  name: `Attendee ${index.toString().padStart(4, "0")}`,
  email: `attendee${index}@example.test`,
  status: "APPROVED",
  source: "INTERNAL",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: `2026-07-${String(version).padStart(2, "0")}T00:00:00.000Z`,
  guestlist: { id: "gl-1" },
  eventDates: [],
  customFieldValues: [
    { customField: { id: "field-1" }, value: `value-${index}` },
  ],
  assignedItems: [],
  checkIns: [],
});

describe("5,000-attendee local performance", () => {
  it("keeps list and substring-search query p95 at or below 50 ms", () => {
    const db = seedFixture();
    const durations: number[] = [];
    for (let index = 0; index < 30; index += 1) {
      const start = performance.now();
      listAttendees(db, {
        workspaceId: "ws-1",
        eventId: "ev-1",
        selectedDateId: null,
        ...(index % 2 === 0 ? { search: `attendee ${index}` } : {}),
      });
      durations.push(performance.now() - start);
    }
    const p95 = percentile95(durations);
    process.stdout.write(
      `[benchmark] list/search query p95=${p95.toFixed(2)}ms\n`,
    );
    expect(p95).toBeLessThanOrEqual(QUERY_P95_LIMIT_MS);
  });

  it("protects 100-record page reconciliation from material regression", () => {
    const db = seedFixture();
    const durations: number[] = [];
    for (let generation = 2; generation <= 11; generation += 1) {
      const start = performance.now();
      applyPulledAttendees(
        db,
        {
          accountId: "user-1",
          workspaceId: "ws-1",
          eventId: "ev-1",
          syncGeneration: generation,
          guestlistNamesById: new Map([["gl-1", "General"]]),
        },
        Array.from({ length: 100 }, (_, index) => pageNode(index, generation)),
      );
      durations.push(performance.now() - start);
    }
    const p95 = percentile95(durations);
    process.stdout.write(
      `[benchmark] 100-row page merge p95=${p95.toFixed(2)}ms\n`,
    );
    expect(p95).toBeLessThanOrEqual(PAGE_MERGE_P95_LIMIT_MS);
  });
});
