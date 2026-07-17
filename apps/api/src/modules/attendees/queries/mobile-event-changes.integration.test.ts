import { attendees } from "@runsheet/database";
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
  type GraphQLBody,
  postGraphQL,
} from "@test/helpers/graphql";
import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Attendee record versioning + the mobileEventChanges incremental feed:
 * version starts at 1 and bumps for core row, check-in/undo (but not a no-op
 * undo), custom-field, date, and assigned-item creation mutations; the feed
 * keysets over (updatedAt, id) with a stable opaque cursor,
 * surfaces soft-deleted tombstones, re-yields re-touched rows after a stored
 * cursor, and enforces attendee.view + cursor/page-size validation.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const UPDATE = /* GraphQL */ `
  mutation Update($id: ID!, $input: UpdateAttendeeInput!) {
    updateAttendee(attendeeId: $id, input: $input) { id }
  }
`;
const SET_VALUES = /* GraphQL */ `
  mutation SetValues($id: ID!, $input: SetAttendeeCustomFieldValuesInput!) {
    setAttendeeCustomFieldValues(attendeeId: $id, input: $input) { id }
  }
`;
const ASSIGN = /* GraphQL */ `
  mutation Assign($attendeeId: ID!, $input: AssignItemInput!) {
    assignItem(attendeeId: $attendeeId, input: $input) { id }
  }
`;
const CHECK_IN = /* GraphQL */ `
  mutation CheckIn($attendeeId: ID!, $input: CheckInAttendeeInput!) {
    checkInAttendee(attendeeId: $attendeeId, input: $input) { id }
  }
`;
const UNDO = /* GraphQL */ `
  mutation Undo($attendeeId: ID!) {
    undoAttendeeCheckIn(attendeeId: $attendeeId) { id }
  }
`;
const DELETE = /* GraphQL */ `
  mutation Delete($id: ID!) { deleteAttendee(attendeeId: $id) { id } }
`;
const ATTENDEE = /* GraphQL */ `
  query Attendee($id: ID!) { attendee(id: $id) { id version deletedAt } }
`;
const CHANGES = /* GraphQL */ `
  query Changes($eventId: ID!, $after: String, $first: Int!) {
    mobileEventChanges(eventId: $eventId, after: $after, first: $first) {
      edges {
        cursor
        node { id name version deletedAt }
      }
      pageInfo { hasNextPage endCursor }
      resumeCursor
      serverTime
    }
  }
`;

type ChangesData = {
  mobileEventChanges: {
    edges: Array<{
      cursor: string;
      node: {
        id: string;
        name: string;
        version: number;
        deletedAt: string | null;
      };
    }>;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    resumeCursor: string | null;
    serverTime: string;
  };
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describeWithTestApp("mobileEventChanges (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
  });

  const createAttendee = async (name: string): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name,
          customFieldValues: [
            { customFieldId: fixture.crewRequiredField.id, value: "B" },
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createAttendee.id ?? "";
  };

  const mutate = async (
    query: string,
    variables: Record<string, unknown>,
  ): Promise<void> => {
    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query,
        variables,
        headers: fixture.owner.auth,
      }),
    );
  };

  const changes = (
    variables: Record<string, unknown>,
    headers = fixture.owner.auth,
  ): Promise<GraphQLBody<ChangesData>> =>
    postGraphQL<ChangesData>({
      app: testApp.app,
      query: CHANGES,
      variables: { eventId: fixture.eventId, first: 100, ...variables },
      headers,
    });

  const idsOf = (body: GraphQLBody<ChangesData>): string[] =>
    (body.data?.mobileEventChanges.edges ?? []).map((edge) => edge.node.id);

  const dbVersion = async (id: string): Promise<number> => {
    const [row] = await testApp
      .getDb()
      .select({ version: attendees.version })
      .from(attendees)
      .where(eq(attendees.id, id));
    return row?.version ?? -1;
  };

  it("bumps for core, check-in, custom-field, date, and item-assignment writes", async () => {
    const id = await createAttendee("Subject");
    expect(await dbVersion(id)).toBe(1);

    // The plain Attendee surface exposes version + deletedAt.
    const read = await postGraphQL<{
      attendee: { version: number; deletedAt: string | null };
    }>({
      app: testApp.app,
      query: ATTENDEE,
      variables: { id },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(read);
    expect(read.data?.attendee.version).toBe(1);
    expect(read.data?.attendee.deletedAt).toBeNull();

    // Core row edit.
    await mutate(UPDATE, { id, input: { name: "Renamed" } });
    expect(await dbVersion(id)).toBe(2);

    // Check-in / undo write only child tables; a no-op undo stays silent.
    await mutate(CHECK_IN, { attendeeId: id, input: {} });
    expect(await dbVersion(id)).toBe(3);
    await mutate(UNDO, { attendeeId: id });
    expect(await dbVersion(id)).toBe(4);
    await mutate(UNDO, { attendeeId: id });
    expect(await dbVersion(id)).toBe(4);

    // Custom-field value change.
    await mutate(SET_VALUES, {
      id,
      input: {
        values: [{ customFieldId: fixture.crewRequiredField.id, value: "B2" }],
      },
    });
    expect(await dbVersion(id)).toBe(5);

    // Attendee-dates change via updateAttendee (dates-only: exactly one bump).
    const dayTwo = await testApp.repos.eventDates.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      startsAt: new Date(Date.now() + 48 * 60 * 60_000),
      endsAt: new Date(Date.now() + 52 * 60 * 60_000),
      name: "Day 2",
    });
    await mutate(UPDATE, {
      id,
      input: { eventDateIds: [fixture.eventDates[0]?.id ?? "", dayTwo.id] },
    });
    expect(await dbVersion(id)).toBe(6);

    // Assigned-item mutation.
    await mutate(ASSIGN, {
      attendeeId: id,
      input: { itemId: fixture.items.open.id },
    });
    expect(await dbVersion(id)).toBe(7);
  });

  it("paginates in (updatedAt, id) order with a stable cursor; a modified row moves last", async () => {
    const first = await createAttendee("First");
    await sleep(5);
    const second = await createAttendee("Second");
    await sleep(5);
    const third = await createAttendee("Third");
    await sleep(5);
    // Modifying the oldest row moves it to the end of the change feed.
    await mutate(UPDATE, { id: first, input: { name: "First v2" } });

    const full = await changes({});
    expectNoGraphQLErrors(full);
    const feed = full.data?.mobileEventChanges;
    expect(feed?.edges.map((edge) => edge.node.id)).toEqual([
      second,
      third,
      first,
    ]);
    expect(feed?.pageInfo.hasNextPage).toBe(false);
    expect(feed?.serverTime).toEqual(expect.any(String));
    expect(feed?.edges.at(-1)?.node.version).toBe(2);

    const pageOne = await changes({ first: 2 });
    expectNoGraphQLErrors(pageOne);
    const one = pageOne.data?.mobileEventChanges;
    expect(one?.edges.map((edge) => edge.node.id)).toEqual([second, third]);
    expect(one?.pageInfo.hasNextPage).toBe(true);

    const pageTwo = await changes({ first: 2, after: one?.pageInfo.endCursor });
    expectNoGraphQLErrors(pageTwo);
    const two = pageTwo.data?.mobileEventChanges;
    expect(two?.edges.map((edge) => edge.node.id)).toEqual([first]);
    expect(two?.pageInfo.hasNextPage).toBe(false);
  });

  it("includes a soft-deleted attendee as a tombstone (deletedAt set, version bumped)", async () => {
    const id = await createAttendee("Doomed");
    await mutate(DELETE, { id });

    const body = await changes({});
    expectNoGraphQLErrors(body);
    const edge = body.data?.mobileEventChanges.edges.find(
      (candidate) => candidate.node.id === id,
    );
    expect(edge).toBeDefined();
    expect(edge?.node.deletedAt).toEqual(expect.any(String));
    expect(edge?.node.version).toBe(2);
  });

  it("re-yields a checked-in attendee after the previously-stored cursor", async () => {
    const id = await createAttendee("Returner");

    const synced = await changes({});
    expectNoGraphQLErrors(synced);
    const cursor = synced.data?.mobileEventChanges.pageInfo.endCursor;
    expect(cursor).toBeTruthy();

    // Fully caught up: nothing after the stored cursor.
    const caughtUp = await changes({ after: cursor });
    expectNoGraphQLErrors(caughtUp);
    expect(caughtUp.data?.mobileEventChanges.edges).toEqual([]);

    await sleep(5);
    await mutate(CHECK_IN, { attendeeId: id, input: {} });

    const delta = await changes({ after: cursor });
    expectNoGraphQLErrors(delta);
    expect(
      delta.data?.mobileEventChanges.edges.map((edge) => edge.node.id),
    ).toEqual([id]);
    expect(delta.data?.mobileEventChanges.edges[0]?.node.version).toBe(2);
  });

  it("delivers a change whose transaction commits after a cursor was issued", async () => {
    const late = await createAttendee("Late commit");
    await createAttendee("Concurrent");

    const drained = await changes({});
    expectNoGraphQLErrors(drained);
    const { pageInfo, resumeCursor } = drained.data!.mobileEventChanges;

    // Postgres now() is transaction-START time, so a write that begins before a
    // drain and commits after it lands its row BEHIND the endCursor that drain
    // issued. Reproduce that shape directly: stamp the row back into the window
    // the drain already read past. A real one gets here by blocking on the row
    // lock that every attendee mutation takes.
    await testApp
      .getDb()
      .update(attendees)
      .set({
        updatedAt: sql`clock_timestamp() - interval '1 second'`,
        version: 99,
      })
      .where(eq(attendees.id, late));

    // Resuming from endCursor loses it forever — nothing re-triggers a full
    // snapshot, so the device would show this attendee as never checked in.
    const fromEnd = await changes({ after: pageInfo.endCursor });
    expectNoGraphQLErrors(fromEnd);
    expect(idsOf(fromEnd)).not.toContain(late);

    // resumeCursor is lagged behind the newest row precisely so it doesn't.
    const fromResume = await changes({ after: resumeCursor });
    expectNoGraphQLErrors(fromResume);
    expect(idsOf(fromResume)).toContain(late);
  });

  it("rejects callers without attendee.view with FORBIDDEN", async () => {
    await createAttendee("Hidden");
    const outsider = await seedAttendeeViewer(testApp, fixture, "none");
    expectGraphQLErrorCode(await changes({}, outsider.auth), "FORBIDDEN");
  });

  it("rejects malformed cursors and invalid page sizes with INVALID_INPUT", async () => {
    expectGraphQLErrorCode(await changes({ after: "!!!" }), "INVALID_INPUT");
    expectGraphQLErrorCode(
      await changes({
        after: Buffer.from('{"u":1,"id":2}').toString("base64url"),
      }),
      "INVALID_INPUT",
    );
    expectGraphQLErrorCode(await changes({ first: 0 }), "INVALID_INPUT");
    expectGraphQLErrorCode(await changes({ first: 101 }), "INVALID_INPUT");
  });
});
