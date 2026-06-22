import { assignedItems } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
  seedAttendeeViewer,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * `Event.checkInRoster` resolver + repository coverage (0035 check-in surface).
 * Proves the server-filtered cursor roster the dashboard relies on: stable
 * keyset pagination, search (name/email/display id/guestlist), the check-in-state
 * and active-date attendance filters, the faceted counts (each excluding its own
 * dimension) vs the fully-filtered `totalCount`, the narrow "issues" definition,
 * per-row remark/item-progress counts, `checkin.view` gating, and event scoping.
 */
const ROSTER = /* GraphQL */ `
  query Roster($eventId: ID!, $filter: CheckInRosterFilter, $first: Int, $after: String) {
    event(id: $eventId) {
      id
      checkInRoster(filter: $filter, first: $first, after: $after) {
        totalCount
        facets { total checkedIn notCheckedIn issues attending notAttending }
        pageInfo { hasNextPage endCursor }
        edges {
          cursor
          remarkCount
          itemSummary { assigned issued issuable }
          node {
            id
            displayId
            name
            status
            activeCheckIn { checkedInAt eventDate { id } }
            eventDates { id }
          }
        }
      }
    }
  }
`;

type RosterFacets = {
  total: number;
  checkedIn: number;
  notCheckedIn: number;
  issues: number;
  attending: number;
  notAttending: number;
};
type RosterEdge = {
  cursor: string;
  remarkCount: number;
  itemSummary: { assigned: number; issued: number; issuable: number };
  node: {
    id: string;
    displayId: string;
    name: string;
    status: string;
    activeCheckIn: {
      checkedInAt: string;
      eventDate: { id: string } | null;
    } | null;
    eventDates: Array<{ id: string }>;
  };
};
type RosterConnection = {
  totalCount: number;
  facets: RosterFacets;
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
  edges: RosterEdge[];
};

describeWithTestApp("Event.checkInRoster (resolver + repo)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let dateOne: string;
  let dateTwo: string;
  /** Attendee ids keyed by their seed name's first word (alice, bob, …). */
  const ids: Record<string, string> = {};

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    const { repos } = testApp;
    const { workspaceId, eventId } = fixture;

    const first = fixture.eventDates[0];
    if (!first) throw new Error("fixture missing event date");
    dateOne = first.id;
    dateTwo = (
      await repos.eventDates.create({
        workspaceId,
        eventId,
        startsAt: new Date(Date.now() + 48 * 3_600_000),
        endsAt: new Date(Date.now() + 52 * 3_600_000),
        name: "Day 2",
      })
    ).id;

    let displayNumber = 0;
    const seedAttendee = async (opts: {
      name: string;
      email?: string;
      guestlistId?: string;
      status?: "pending" | "approved" | "declined";
      dateIds?: string[];
      checkedInOn?: string | null;
      items?: Array<{
        status: "pending" | "approved" | "declined" | "revoked";
        issued?: boolean;
        eventDateId?: string | null;
      }>;
      remarks?: number;
    }): Promise<string> => {
      displayNumber += 1;
      const attendee = await repos.attendees.create({
        workspaceId,
        eventId,
        guestlistId: opts.guestlistId ?? fixture.crewGuestlist.id,
        displayNumber,
        name: opts.name,
        email: opts.email ?? null,
        status: opts.status ?? "approved",
      });
      for (const eventDateId of opts.dateIds ?? []) {
        await repos.attendeeDates.create({
          workspaceId,
          attendeeId: attendee.id,
          eventDateId,
        });
      }
      if (opts.checkedInOn !== undefined) {
        await repos.checkIns.create({
          workspaceId,
          eventId,
          attendeeId: attendee.id,
          eventDateId: opts.checkedInOn,
          checkedInByActorType: "user",
          checkedInByActorId: fixture.owner.id,
        });
      }
      for (const item of opts.items ?? []) {
        const row = await repos.assignedItems.create({
          workspaceId,
          eventId,
          attendeeId: attendee.id,
          itemId: fixture.items.open.id,
          status: item.status,
          eventDateId: item.eventDateId ?? null,
        });
        if (item.issued) {
          await testApp
            .getDb()
            .update(assignedItems)
            .set({ issuedAt: new Date() })
            .where(eq(assignedItems.id, row.id));
        }
      }
      for (let i = 0; i < (opts.remarks ?? 0); i += 1) {
        await repos.attendeeRemarks.create({
          workspaceId,
          eventId,
          attendeeId: attendee.id,
          body: `Remark ${i}`,
        });
      }
      const key = opts.name.split(" ")[0]?.toLowerCase() ?? opts.name;
      ids[key] = attendee.id;
      return attendee.id;
    };

    // 1 Alice: approved, attends both, checked in on day 1, 2 items (1 issued), 2 remarks.
    await seedAttendee({
      name: "Alice Crew",
      email: "alice@x.com",
      dateIds: [dateOne, dateTwo],
      checkedInOn: dateOne,
      items: [
        { status: "approved", issued: true },
        { status: "approved", issued: false },
      ],
      remarks: 2,
    });
    // 2 Bob: approved, attends day 1 only, not checked in, 1 unissued item.
    await seedAttendee({
      name: "Bob Crew",
      email: "bob@x.com",
      dateIds: [dateOne],
      items: [{ status: "approved", issued: false }],
    });
    // 3 Cara: pending (an issue), VIP, attends both, not checked in.
    await seedAttendee({
      name: "Cara Vip",
      email: "cara@x.com",
      guestlistId: fixture.vipGuestlist.id,
      status: "pending",
      dateIds: [dateOne, dateTwo],
    });
    // 4 Dan: declined (an issue), attends day 2 only.
    await seedAttendee({
      name: "Dan Crew",
      email: "dan@x.com",
      status: "declined",
      dateIds: [dateTwo],
    });
    // 5 Eve: approved but holds a revoked item (an issue), attends day 2 only.
    await seedAttendee({
      name: "Eve Crew",
      email: "eve@x.com",
      dateIds: [dateTwo],
      items: [{ status: "revoked" }],
    });
    // 6 Finn: approved, attends both, checked in on day 2; one event-level issued
    // item + one day-2-only unissued item (excluded from the day-1 summary).
    await seedAttendee({
      name: "Finn Crew",
      email: "finn@x.com",
      dateIds: [dateOne, dateTwo],
      checkedInOn: dateTwo,
      items: [
        { status: "approved", issued: true, eventDateId: null },
        { status: "approved", issued: false, eventDateId: dateTwo },
      ],
    });
  });

  const roster = async (
    filter?: Record<string, unknown>,
    page?: { first?: number; after?: string },
  ): Promise<RosterConnection> => {
    const body = await postGraphQL<{
      event: { checkInRoster: RosterConnection };
    }>({
      app: testApp.app,
      query: ROSTER,
      variables: { eventId: fixture.eventId, filter, ...page },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    const connection = body.data?.event.checkInRoster;
    if (!connection) throw new Error("checkInRoster missing");
    return connection;
  };

  const nodeIds = (connection: RosterConnection): string[] =>
    connection.edges.map((edge) => edge.node.id);

  /** Seeded attendee id by key — throws if absent (guards the Record access). */
  const idOf = (key: string): string => {
    const value = ids[key];
    if (!value) throw new Error(`missing seeded attendee id: ${key}`);
    return value;
  };

  it("facets count the active-date context; totalCount is the fully-filtered result", async () => {
    const { facets, totalCount } = await roster({ eventDateId: dateOne });
    expect(facets).toEqual({
      total: 6,
      checkedIn: 1, // Alice (checked in on day 1; Finn is checked in on day 2)
      notCheckedIn: 5,
      issues: 3, // Cara (pending) + Dan (declined) + Eve (revoked item)
      attending: 4, // Alice, Bob, Cara, Finn
      notAttending: 2, // Dan, Eve
    });
    expect(totalCount).toBe(6);
  });

  it("each facet excludes its own dimension while totalCount applies every filter", async () => {
    // Attending filter narrows rows + totalCount, but the attendance facets
    // (which exclude dateScope) still report the whole base context.
    const attending = await roster({
      eventDateId: dateOne,
      dateScope: "ATTENDING",
    });
    expect(new Set(nodeIds(attending))).toEqual(
      new Set([ids.alice, ids.bob, ids.cara, ids.finn]),
    );
    expect(attending.totalCount).toBe(4);
    expect(attending.facets.attending).toBe(4);
    expect(attending.facets.notAttending).toBe(2);
    // Check-in facets DO include the active dateScope. Of the day-1 attendees,
    // only Alice is checked in *for day 1* (Finn is checked in for day 2).
    expect(attending.facets.checkedIn).toBe(1); // Alice
    expect(attending.facets.notCheckedIn).toBe(3); // Bob + Cara + Finn

    // Checked-in segment narrows rows, but the check-in facets (which exclude
    // checkInState) still report the whole base context.
    const checkedIn = await roster({
      eventDateId: dateOne,
      checkInState: "CHECKED_IN",
    });
    // Only Alice is checked in for day 1; Finn's check-in is on day 2.
    expect(new Set(nodeIds(checkedIn))).toEqual(new Set([ids.alice]));
    expect(checkedIn.totalCount).toBe(1);
    expect(checkedIn.facets.checkedIn).toBe(1);
    expect(checkedIn.facets.notCheckedIn).toBe(5);
    // Attendance facets DO include the active checkInState (the only day-1
    // checked-in attendee, Alice, attends day 1).
    expect(checkedIn.facets.attending).toBe(1);
    expect(checkedIn.facets.notAttending).toBe(0);
  });

  it("the issues segment is narrow: not-approved or a revoked item, never just unissued", async () => {
    const issues = await roster({
      eventDateId: dateOne,
      checkInState: "ISSUES",
    });
    expect(new Set(nodeIds(issues))).toEqual(
      new Set([ids.cara, ids.dan, ids.eve]),
    );
    // Bob is approved with an unissued item — not an issue.
    expect(nodeIds(issues)).not.toContain(ids.bob);
  });

  it("filters by check-in state and active-date attendance", async () => {
    const notIn = await roster({
      eventDateId: dateOne,
      dateScope: "ATTENDING",
      checkInState: "NOT_CHECKED_IN",
    });
    // Day-1 attendees not checked in for day 1: Bob, Cara, and Finn (Finn's
    // active check-in is on day 2, so he is not checked in for day 1).
    expect(new Set(nodeIds(notIn))).toEqual(
      new Set([ids.bob, ids.cara, ids.finn]),
    );

    const notAttending = await roster({
      eventDateId: dateOne,
      dateScope: "NOT_ATTENDING",
    });
    expect(new Set(nodeIds(notAttending))).toEqual(new Set([ids.dan, ids.eve]));
  });

  it("searches by name, email, display id, bare number, and guestlist name", async () => {
    expect(nodeIds(await roster({ search: "alice" }))).toEqual([ids.alice]);
    expect(nodeIds(await roster({ search: "bob@x.com" }))).toEqual([ids.bob]);
    // Bob is CRW-2 (display number 2).
    expect(nodeIds(await roster({ search: "CRW-2" }))).toEqual([ids.bob]);
    expect(nodeIds(await roster({ search: "2" }))).toEqual([ids.bob]);
    // Only Cara is on the VIP guestlist.
    expect(nodeIds(await roster({ search: "VIP" }))).toEqual([ids.cara]);
  });

  it("filters by guestlist", async () => {
    const vip = await roster({ guestlistId: fixture.vipGuestlist.id });
    expect(nodeIds(vip)).toEqual([ids.cara]);
  });

  it("paginates with a stable keyset cursor (no duplicate or missing rows)", async () => {
    const collected: string[] = [];
    let after: string | undefined;
    for (let guard = 0; guard < 10; guard += 1) {
      const page = await roster(
        undefined,
        after ? { first: 2, after } : { first: 2 },
      );
      collected.push(...nodeIds(page));
      if (!page.pageInfo.hasNextPage) break;
      after = page.pageInfo.endCursor ?? undefined;
    }
    // Grouped order: pending (Cara) → approved (Alice, Bob, Eve, Finn by display
    // number) → declined (Dan).
    expect(collected).toEqual([
      ids.cara,
      ids.alice,
      ids.bob,
      ids.eve,
      ids.finn,
      ids.dan,
    ]);
    expect(new Set(collected).size).toBe(collected.length);
  });

  it("carries per-row remark + active-date item-progress counts and check-in summary", async () => {
    const edges = (await roster({ eventDateId: dateOne })).edges;
    const byId = new Map(edges.map((edge) => [edge.node.id, edge]));

    const alice = byId.get(idOf("alice"));
    expect(alice?.remarkCount).toBe(2);
    expect(alice?.itemSummary).toEqual({ assigned: 2, issued: 1, issuable: 1 });
    expect(alice?.node.activeCheckIn?.eventDate?.id).toBe(dateOne);

    const bob = byId.get(idOf("bob"));
    expect(bob?.remarkCount).toBe(0);
    expect(bob?.itemSummary).toEqual({ assigned: 1, issued: 0, issuable: 1 });
    expect(bob?.node.activeCheckIn).toBeNull();

    // Finn's day-2-only item is excluded from the day-1 summary.
    const finn = byId.get(idOf("finn"));
    expect(finn?.itemSummary).toEqual({ assigned: 1, issued: 1, issuable: 0 });
  });

  it("requires checkin.view (a viewer without it is forbidden)", async () => {
    const viewer = await seedAttendeeViewer(testApp, fixture, "none");
    const body = await postGraphQL({
      app: testApp.app,
      query: ROSTER,
      variables: { eventId: fixture.eventId, filter: {} },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("scopes the roster to its own event", async () => {
    const { repos } = testApp;
    const otherEvent = await repos.events.create({
      workspaceId: fixture.workspaceId,
      name: "Other",
      slug: `other-${Date.now()}`,
      timezone: "UTC",
      status: "active",
      createdBy: fixture.owner.id,
      updatedBy: fixture.owner.id,
    });
    const otherGuestlist = await repos.guestlists.create({
      workspaceId: fixture.workspaceId,
      eventId: otherEvent.id,
      name: "Other Crew",
      slug: `other-crew-${Date.now()}`,
      codePrefix: "OTH",
      sortOrder: 0,
    });
    await repos.attendees.create({
      workspaceId: fixture.workspaceId,
      eventId: otherEvent.id,
      guestlistId: otherGuestlist.id,
      displayNumber: 1,
      name: "Outsider",
      status: "approved",
    });

    const connection = await roster();
    expect(connection.totalCount).toBe(6);
    expect(connection.edges).toHaveLength(6);
  });
});
