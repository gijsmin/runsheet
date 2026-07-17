import { describe, expect, it, vi } from "vitest";
import { ensureAccountIsolation } from "@/db/maintenance";
import {
  attendeeRelations,
  attendeeRemarks,
  attendees,
  events,
  outboxOperations,
} from "@/db/schema";
import type { SyncAttendeeNode } from "@/features/attendees/attendee.types";
import { getAttendeeDetail } from "@/features/attendees/repositories/attendee-repository";
import { createAttendeeLocal } from "@/features/attendees/repositories/attendee-write-repository";
import { getEventSyncMeta } from "@/features/events/repositories/event-repository";
import { makeTestDb } from "@/test/sqlite";
import { runPull, runWorkspacePull } from "./pull-runner";
import { createSyncTransport } from "./sync-transport";
import type {
  ChangesPage,
  EventScopePayload,
  SyncTransport,
} from "./sync-transport.types";

const scopePayload: EventScopePayload = {
  event: {
    id: "ev-1",
    slug: "launch",
    name: "Launch Night",
    timezone: "Europe/Amsterdam",
    status: "ACTIVE",
    scheduleState: "CURRENT",
    permissions: ["attendee.view", "checkin.view", "checkin.perform"],
    updatedAt: "2026-07-01T00:00:00.000Z",
    dates: [
      {
        id: "d-1",
        startsAt: "2026-07-12T18:00:00.000Z",
        endsAt: "2026-07-13T02:00:00.000Z",
        name: null,
        isShowDay: true,
      },
    ],
  },
  guestlists: [
    {
      id: "gl-1",
      name: "VIP",
      slug: "vip",
      codePrefix: "VIP",
      color: "#111111",
      status: "ACTIVE",
      sortOrder: 0,
      customFields: [],
    },
  ],
  attendeeCount: 3,
};

const attendeeNode = (
  id: string,
  overrides: Partial<SyncAttendeeNode> = {},
): SyncAttendeeNode => ({
  id,
  version: 1,
  deletedAt: null,
  displayNumber: 1,
  displayId: `VIP-${id}`,
  name: `Attendee ${id}`,
  email: null,
  status: "APPROVED",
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

/** A page whose resume cursor defaults to its end cursor; set it to pin the split. */
type FakePage = Omit<ChangesPage, "resumeCursor"> &
  Partial<Pick<ChangesPage, "resumeCursor">>;

const pagedTransport = (pages: FakePage[]): SyncTransport => {
  let call = 0;
  return {
    fetchEventsOverview: vi.fn(async () => []),
    fetchEventScope: vi.fn(async () => scopePayload),
    fetchEventChanges: vi.fn(async () => {
      const page = pages[call];
      call += 1;
      if (!page) throw new Error("no more pages");
      return { ...page, resumeCursor: page.resumeCursor ?? page.endCursor };
    }),
    fetchEventItems: vi.fn(async () => []),
    fetchWorkspacePermissions: vi.fn(async () => null),
  };
};

const pullScope = {
  accountId: "user-1",
  workspaceId: "ws-1",
  eventId: "ev-1",
};

describe("runPull", () => {
  it("pauses event pulls while an attendee create has an ambiguous outcome", async () => {
    const db = makeTestDb();
    createAttendeeLocal(db, {
      localId: "local-1",
      idempotencyKey: "create-1",
      ...pullScope,
      input: {
        guestlistId: "gl-1",
        name: "Offline attendee",
        eventDateIds: [],
        customFieldValues: [],
      },
    });
    const transport = pagedTransport([
      { nodes: [], endCursor: "c-1", hasNextPage: false },
    ]);

    expect(await runPull(db, transport, pullScope)).toBe(false);
    expect(transport.fetchEventScope).not.toHaveBeenCalled();
    expect(db.select().from(attendees).all()).toHaveLength(1);

    db.update(outboxOperations).set({ status: "failed" }).run();
    expect(await runPull(db, transport, pullScope)).toBe(true);
    expect(transport.fetchEventScope).toHaveBeenCalledOnce();
  });

  it("does not apply a response after the local database changes accounts", async () => {
    const db = makeTestDb();
    ensureAccountIsolation(db, "user-1");
    const transport = pagedTransport([
      { nodes: [attendeeNode("a1")], endCursor: "c-1", hasNextPage: false },
    ]);
    vi.mocked(transport.fetchEventScope).mockImplementation(async () => {
      ensureAccountIsolation(db, "user-2");
      return scopePayload;
    });

    const completed = await runPull(db, transport, pullScope);

    expect(completed).toBe(false);
    expect(db.select().from(events).all()).toEqual([]);
    expect(db.select().from(attendees).all()).toEqual([]);
    expect(transport.fetchEventChanges).not.toHaveBeenCalled();
  });

  it("pages with the end cursor but persists the server's lagged resume cursor", async () => {
    const db = makeTestDb();
    const transport = pagedTransport([
      {
        nodes: [attendeeNode("a1")],
        endCursor: "end-1",
        resumeCursor: "lagged-1",
        hasNextPage: true,
      },
      {
        nodes: [attendeeNode("a2")],
        endCursor: "end-2",
        resumeCursor: "lagged-2",
        hasNextPage: false,
      },
    ]);

    await runPull(db, transport, pullScope);

    // Paging follows endCursor, so the drain still advances at full speed...
    expect(transport.fetchEventChanges).toHaveBeenNthCalledWith(
      2,
      "ev-1",
      "end-1",
      100,
      false,
      false,
      false,
    );
    // ...while the stored resume point stays behind it. Persisting endCursor
    // here would step over any write that commits after this page was read.
    expect(getEventSyncMeta(db, "ws-1", "ev-1")).toMatchObject({
      changesCursor: "lagged-2",
    });
  });

  it("keeps the stored cursor when a later drain finds nothing changed", async () => {
    const db = makeTestDb();
    const transport = pagedTransport([
      {
        nodes: [attendeeNode("a1")],
        endCursor: "end-1",
        resumeCursor: "lagged-1",
        hasNextPage: false,
      },
      { nodes: [], endCursor: null, resumeCursor: null, hasNextPage: false },
    ]);

    await runPull(db, transport, pullScope);
    await runPull(db, transport, pullScope);

    // An empty page carries no resume cursor; a quiet event must not lose the
    // one it already has.
    expect(getEventSyncMeta(db, "ws-1", "ev-1")).toMatchObject({
      changesCursor: "lagged-1",
    });
  });

  it("drains all pages, persists the cursor per page, and reports progress", async () => {
    const db = makeTestDb();
    const transport = pagedTransport([
      {
        nodes: [attendeeNode("a1"), attendeeNode("a2")],
        endCursor: "c-1",
        hasNextPage: true,
      },
      { nodes: [attendeeNode("a3")], endCursor: "c-2", hasNextPage: false },
    ]);
    const progress: number[] = [];

    await runPull(db, transport, pullScope, (p) => progress.push(p.page));

    expect(db.select().from(attendees).all()).toHaveLength(3);
    expect(getEventSyncMeta(db, "ws-1", "ev-1")).toMatchObject({
      changesCursor: "c-2",
      syncGeneration: 1,
    });
    expect(progress).toEqual([1, 2]);
    expect(transport.fetchEventChanges).toHaveBeenNthCalledWith(
      1,
      "ev-1",
      null,
      100,
      false,
      false,
      false,
    );
    expect(transport.fetchEventChanges).toHaveBeenNthCalledWith(
      2,
      "ev-1",
      "c-1",
      100,
      false,
      false,
      false,
    );
  });

  it("fails closed when a change-feed page does not advance", async () => {
    const db = makeTestDb();
    const transport = pagedTransport([
      {
        nodes: [attendeeNode("a1")],
        endCursor: null,
        hasNextPage: true,
      },
    ]);

    await expect(runPull(db, transport, pullScope)).rejects.toThrow(
      "Change feed pagination did not advance",
    );

    expect(db.select().from(attendees).all()).toEqual([]);
  });

  it("resumes an interrupted drain from the stored cursor", async () => {
    const db = makeTestDb();
    const failing = pagedTransport([
      {
        nodes: [attendeeNode("a1")],
        endCursor: "c-1",
        hasNextPage: true,
      },
    ]);
    // Second page throws ("no more pages") — simulating a dropped connection.
    await expect(runPull(db, failing, pullScope)).rejects.toThrow();
    expect(getEventSyncMeta(db, "ws-1", "ev-1")).toMatchObject({
      changesCursor: "c-1",
      fullSnapshotGeneration: 1,
    });

    const resumed = pagedTransport([
      { nodes: [attendeeNode("a2")], endCursor: "c-2", hasNextPage: false },
    ]);
    await runPull(db, resumed, pullScope);
    expect(resumed.fetchEventChanges).toHaveBeenCalledWith(
      "ev-1",
      "c-1",
      100,
      false,
      false,
      false,
    );
    expect(db.select().from(attendees).all()).toHaveLength(2);
    expect(getEventSyncMeta(db, "ws-1", "ev-1")).toMatchObject({
      syncGeneration: 1,
      fullSnapshotGeneration: null,
    });
  });

  it("sweeps vanished rows only on a from-scratch drain", async () => {
    const db = makeTestDb();
    await runPull(
      db,
      pagedTransport([
        {
          nodes: [attendeeNode("a1"), attendeeNode("a2")],
          endCursor: "c-1",
          hasNextPage: false,
        },
      ]),
      pullScope,
    );
    expect(db.select().from(attendees).all()).toHaveLength(2);

    // Incremental drain returning only a1: a2 must NOT be swept.
    await runPull(
      db,
      pagedTransport([
        { nodes: [attendeeNode("a1")], endCursor: "c-2", hasNextPage: false },
      ]),
      pullScope,
    );
    expect(db.select().from(attendees).all()).toHaveLength(2);
  });

  it("applies tombstones from the incremental feed", async () => {
    const db = makeTestDb();
    await runPull(
      db,
      pagedTransport([
        {
          nodes: [attendeeNode("a1"), attendeeNode("a2")],
          endCursor: "c-1",
          hasNextPage: false,
        },
      ]),
      pullScope,
    );

    await runPull(
      db,
      pagedTransport([
        {
          nodes: [
            attendeeNode("a2", { deletedAt: "2026-07-02T00:00:00.000Z" }),
          ],
          endCursor: "c-2",
          hasNextPage: false,
        },
      ]),
      pullScope,
    );

    expect(getAttendeeDetail(db, "a2", pullScope)).toBeNull();
    expect(getAttendeeDetail(db, "a1", pullScope)).not.toBeNull();
  });

  it("evicts attendee data immediately after attendee.view is lost", async () => {
    const db = makeTestDb();
    await runPull(
      db,
      pagedTransport([
        { nodes: [attendeeNode("a1")], endCursor: "c-1", hasNextPage: false },
      ]),
      pullScope,
    );
    const restricted = pagedTransport([]);
    vi.mocked(restricted.fetchEventScope).mockResolvedValue({
      ...scopePayload,
      event: { ...scopePayload.event, permissions: [] },
    });

    await runPull(db, restricted, pullScope);

    expect(db.select().from(attendees).all()).toEqual([]);
    expect(restricted.fetchEventChanges).not.toHaveBeenCalled();
  });

  it("evicts queued work and rows when attendee.view is lost", async () => {
    const db = makeTestDb();
    createAttendeeLocal(db, {
      localId: "local-1",
      idempotencyKey: "create-1",
      ...pullScope,
      input: {
        guestlistId: "gl-1",
        name: "Offline attendee",
        eventDateIds: [],
        customFieldValues: [],
      },
    });
    // Confirmed permission revocation fails closed, including terminal intent.
    db.update(outboxOperations).set({ status: "failed" }).run();
    const restricted = pagedTransport([]);
    vi.mocked(restricted.fetchEventScope).mockResolvedValue({
      ...scopePayload,
      event: { ...scopePayload.event, permissions: [] },
    });

    expect(await runPull(db, restricted, pullScope)).toBe(true);

    expect(db.select().from(attendees).all()).toEqual([]);
    expect(db.select().from(outboxOperations).all()).toEqual([]);
    expect(restricted.fetchEventChanges).not.toHaveBeenCalled();
  });

  it("asks for remarks and relations only with their view permissions, evicting on loss", async () => {
    const db = makeTestDb();
    const granted = pagedTransport([
      {
        nodes: [
          attendeeNode("a1", {
            remarks: [
              {
                id: "r-1",
                body: "Gate B",
                createdAt: "2026-07-02T09:00:00.000Z",
                updatedAt: "2026-07-02T09:00:00.000Z",
                createdBy: null,
                createdByTitle: null,
              },
            ],
            relatedAttendees: [
              { relationType: "plus_one", attendee: { id: "a2" } },
            ],
          }),
          attendeeNode("a2"),
        ],
        endCursor: "c-1",
        hasNextPage: false,
      },
    ]);
    vi.mocked(granted.fetchEventScope).mockResolvedValue({
      ...scopePayload,
      event: {
        ...scopePayload.event,
        permissions: [
          ...scopePayload.event.permissions,
          "attendee.remarks.view",
          "attendee.related.view",
        ],
      },
    });
    await runPull(db, granted, pullScope);

    expect(granted.fetchEventChanges).toHaveBeenCalledWith(
      "ev-1",
      null,
      100,
      false,
      true,
      true,
    );
    expect(db.select().from(attendeeRemarks).all()).toHaveLength(1);
    expect(db.select().from(attendeeRelations).all()).toHaveLength(1);

    // Both view permissions revoked: cached copies are a leak — clear them.
    const revoked = pagedTransport([
      { nodes: [], endCursor: null, hasNextPage: false },
    ]);
    await runPull(db, revoked, pullScope);
    expect(revoked.fetchEventChanges).toHaveBeenCalledWith(
      "ev-1",
      "c-1",
      100,
      false,
      false,
      false,
    );
    expect(db.select().from(attendeeRemarks).all()).toEqual([]);
    expect(db.select().from(attendeeRelations).all()).toEqual([]);

    const regained = pagedTransport([
      {
        nodes: [
          attendeeNode("a1", {
            remarks: [
              {
                id: "remark-1",
                body: "Visible again",
                createdAt: "2026-07-01T00:00:00.000Z",
                updatedAt: "2026-07-01T00:00:00.000Z",
                createdBy: null,
                createdByTitle: null,
              },
            ],
            relatedAttendees: [],
          }),
        ],
        endCursor: "c-2",
        hasNextPage: false,
      },
    ]);
    vi.mocked(regained.fetchEventScope).mockResolvedValue({
      ...scopePayload,
      event: {
        ...scopePayload.event,
        permissions: [
          ...scopePayload.event.permissions,
          "attendee.remarks.view",
          "attendee.related.view",
        ],
      },
    });
    await runPull(db, regained, pullScope);
    expect(regained.fetchEventChanges).toHaveBeenCalledWith(
      "ev-1",
      null,
      100,
      false,
      true,
      true,
    );
    expect(db.select().from(attendeeRemarks).all()).toHaveLength(1);
  });

  it("removes events omitted by an authoritative workspace overview", async () => {
    const db = makeTestDb();
    await runPull(
      db,
      pagedTransport([
        { nodes: [attendeeNode("a1")], endCursor: "c-1", hasNextPage: false },
      ]),
      pullScope,
    );
    const transport = pagedTransport([]);
    vi.mocked(transport.fetchEventsOverview).mockResolvedValue([]);

    await runWorkspacePull(db, transport, {
      accountId: "user-1",
      workspaceId: "ws-1",
      workspaceSlug: "workspace",
    });

    expect(db.select().from(events).all()).toEqual([]);
    expect(db.select().from(attendees).all()).toEqual([]);
  });

  it("evicts inactive event attendee data when workspace refresh confirms permission loss", async () => {
    const db = makeTestDb();
    await runPull(
      db,
      pagedTransport([
        { nodes: [attendeeNode("a1")], endCursor: "c-1", hasNextPage: false },
      ]),
      pullScope,
    );
    createAttendeeLocal(db, {
      localId: "queued-local",
      idempotencyKey: "queued-op",
      ...pullScope,
      input: {
        guestlistId: "gl-1",
        name: "Queued attendee",
        eventDateIds: [],
        customFieldValues: [],
      },
    });
    const transport = pagedTransport([]);
    vi.mocked(transport.fetchEventsOverview).mockResolvedValue([
      {
        id: "ev-1",
        slug: "event",
        name: "Event",
        timezone: "Europe/Amsterdam",
        status: "ACTIVE",
        scheduleState: "CURRENT",
        permissions: ["event.view"],
        firstStartsAt: null,
        updatedAt: "2026-07-02T00:00:00.000Z",
      },
    ]);

    await runWorkspacePull(db, transport, {
      accountId: "user-1",
      workspaceId: "ws-1",
      workspaceSlug: "workspace",
    });

    expect(db.select().from(events).all()).toHaveLength(1);
    expect(db.select().from(attendees).all()).toEqual([]);
    expect(db.select().from(outboxOperations).all()).toEqual([]);
  });

  it("loads every event page before evicting omitted local data", async () => {
    const db = makeTestDb();
    ensureAccountIsolation(db, "user-1");
    const overviewNodes = Array.from({ length: 101 }, (_, index) => ({
      id: `ev-${index + 1}`,
      slug: `event-${index + 1}`,
      name: `Event ${index + 1}`,
      timezone: "Europe/Amsterdam",
      status: "ACTIVE",
      scheduleState: "CURRENT",
      permissions: ["attendee.view"],
      updatedAt: "2026-07-01T00:00:00.000Z",
      dates: [] as { startsAt: string }[],
    }));
    db.insert(events)
      .values(
        overviewNodes.map((node) => ({
          id: node.id,
          accountId: "user-1",
          workspaceId: "ws-1",
          slug: node.slug,
          name: node.name,
          timezone: node.timezone,
          status: node.status,
          scheduleState: node.scheduleState,
        })),
      )
      .run();
    createAttendeeLocal(db, {
      localId: "local-101",
      idempotencyKey: "create-101",
      accountId: "user-1",
      workspaceId: "ws-1",
      eventId: "ev-101",
      input: {
        guestlistId: "gl-101",
        name: "Queued attendee",
        eventDateIds: [],
        customFieldValues: [],
      },
    });

    const query = vi.fn(
      (_document: unknown, variables: Record<string, unknown>) => ({
        toPromise: async () => {
          if ("workspaceSlug" in variables) {
            const after = variables.after ?? null;
            return {
              data: {
                events:
                  after === null
                    ? {
                        edges: overviewNodes
                          .slice(0, 100)
                          .map((node) => ({ node })),
                        pageInfo: {
                          hasNextPage: true,
                          endCursor: "cursor-100",
                        },
                      }
                    : {
                        edges: [{ node: overviewNodes[100] }],
                        pageInfo: {
                          hasNextPage: false,
                          endCursor: "cursor-101",
                        },
                      },
              },
            };
          }
          return { data: { workspaceBySlug: null } };
        },
      }),
    );
    const transport = createSyncTransport(() => ({ query }) as never);

    await runWorkspacePull(db, transport, {
      accountId: "user-1",
      workspaceId: "ws-1",
      workspaceSlug: "workspace",
    });

    expect(db.select().from(events).all()).toHaveLength(101);
    expect(db.select().from(outboxOperations).all()).toHaveLength(1);
    expect(query).toHaveBeenNthCalledWith(1, expect.anything(), {
      workspaceSlug: "workspace",
      after: null,
      first: 100,
    });
    expect(query).toHaveBeenNthCalledWith(2, expect.anything(), {
      workspaceSlug: "workspace",
      after: "cursor-100",
      first: 100,
    });
  });
});
