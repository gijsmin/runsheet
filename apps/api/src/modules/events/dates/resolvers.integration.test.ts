import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  activateGraphQLEvent,
  createActiveGraphQLEvent,
  createGraphQLEvent,
  removeGraphQLEventDate,
} from "@test/helpers/events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

const CREATE_EVENT_DATE = /* GraphQL */ `
  mutation CED($eventId: ID!, $input: CreateEventDateInput!) {
    createEventDate(eventId: $eventId, input: $input) {
      id startsAt endsAt name isShowDay
    }
  }
`;

const UPDATE_EVENT_DATE = /* GraphQL */ `
  mutation UED($eventDateId: ID!, $input: UpdateEventDateInput!) {
    updateEventDate(eventDateId: $eventDateId, input: $input) {
      id startsAt endsAt
    }
  }
`;

const EVENT_DATES_QUERY = /* GraphQL */ `
  query EDs($eventId: ID!) {
    eventDates(eventId: $eventId) { id startsAt name }
  }
`;

const ARCHIVE_EVENT = /* GraphQL */ `
  mutation ArE($eventId: ID!) { archiveEvent(eventId: $eventId) { id } }
`;

const DELETE_EVENT = /* GraphQL */ `
  mutation SE($eventId: ID!) { deleteEvent(eventId: $eventId) { id } }
`;

const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();
const HOUR = 60 * 60_000;

describeWithTestApp("event date resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("createEventDate persists window and name", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    const startsAt = iso(2 * HOUR);
    const endsAt = iso(3 * HOUR);
    const body = await postGraphQL<{
      createEventDate: { id: string; startsAt: string; name: string | null };
    }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt, endsAt, name: "Opening" },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.createEventDate.name).toBe("Opening");
  });

  it("createEventDate with endsAt <= startsAt is rejected", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    const startsAt = iso(3 * HOUR);
    const endsAt = iso(2 * HOUR);
    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: { eventId, input: { startsAt, endsAt } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("overlap is rejected and touching boundaries are allowed", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(3 * HOUR) },
      },
      headers: me.auth,
    });

    const overlap = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(2 * HOUR), endsAt: iso(4 * HOUR) },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(overlap, "INVALID_INPUT");

    // Touching boundary: starts exactly when previous ends.
    const touching = await postGraphQL<{ createEventDate: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(3 * HOUR), endsAt: iso(4 * HOUR) },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(touching);
    expect(touching.data?.createEventDate.id).toBeTruthy();
  });

  it("eventDates list is ordered by (startsAt, name)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(5 * HOUR), endsAt: iso(6 * HOUR), name: "B" },
      },
      headers: me.auth,
    });
    await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR), name: "A" },
      },
      headers: me.auth,
    });

    const list = await postGraphQL<{
      eventDates: Array<{ name: string | null }>;
    }>({
      app: testApp.app,
      query: EVENT_DATES_QUERY,
      variables: { eventId },
      headers: me.auth,
    });
    expect(list.data?.eventDates.map((d) => d.name)).toEqual(["A", "B"]);
  });

  it("removeEventDate allows draft event count to reach zero", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    const created = await postGraphQL<{
      createEventDate: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    const dateId = created.data?.createEventDate.id ?? "";

    const body = await removeGraphQLEventDate(testApp.app, me.auth, {
      eventDateId: dateId,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.removeEventDate).toBe(dateId);
  });

  it("removeEventDate on active event with one remaining date is rejected", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    const created = await postGraphQL<{ createEventDate: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    const dateId = created.data?.createEventDate.id ?? "";

    await activateGraphQLEvent(testApp.app, me.auth, { eventId });

    const body = await removeGraphQLEventDate(testApp.app, me.auth, {
      eventDateId: dateId,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("createEventDate is rejected when parent event is archived", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    await activateGraphQLEvent(testApp.app, me.auth, { eventId });
    await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(3 * HOUR), endsAt: iso(4 * HOUR) },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("createEventDate is rejected when parent event is deleted", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "NOT_FOUND");
  });

  it("updateEventDate rejects merged window where endsAt <= startsAt", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    const created = await postGraphQL<{ createEventDate: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    const dateId = created.data?.createEventDate.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_DATE,
      variables: {
        eventDateId: dateId,
        input: { startsAt: iso(3 * HOUR) },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("updateEventDate rejects null date boundaries", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    const created = await postGraphQL<{ createEventDate: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    const dateId = created.data?.createEventDate.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_DATE,
      variables: {
        eventDateId: dateId,
        input: { startsAt: null },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("updateEventDate rejects overlap and allows touching boundaries", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);

    const first = await postGraphQL<{ createEventDate: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    const second = await postGraphQL<{ createEventDate: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(3 * HOUR), endsAt: iso(4 * HOUR) },
      },
      headers: me.auth,
    });

    const overlap = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_DATE,
      variables: {
        eventDateId: second.data?.createEventDate.id,
        input: { startsAt: iso(1.5 * HOUR) },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(overlap, "INVALID_INPUT");

    const touching = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_DATE,
      variables: {
        eventDateId: second.data?.createEventDate.id,
        input: { startsAt: iso(2 * HOUR) },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(touching);
    expect(first.data?.createEventDate.id).toBeTruthy();
  });

  it("createEventDate by a non-member returns FORBIDDEN on an active event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const { id: eventId } = await createActiveGraphQLEvent(
      testApp.app,
      owner.auth,
      { workspaceId: wsId },
    );
    const outsider = await registerGraphQLUser(testApp.app);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(10 * HOUR), endsAt: iso(11 * HOUR) },
      },
      headers: outsider.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("createEventDate by a non-member returns FORBIDDEN (not INVALID_INPUT) on an archived event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const { eventId } = await seedArchivedEventWithDate(owner.auth);
    const outsider = await registerGraphQLUser(testApp.app);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT_DATE,
      variables: {
        eventId,
        input: { startsAt: iso(10 * HOUR), endsAt: iso(11 * HOUR) },
      },
      headers: outsider.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("updateEventDate by a non-member returns FORBIDDEN (not INVALID_INPUT) on an archived event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const { dateId } = await seedArchivedEventWithDate(owner.auth);
    const outsider = await registerGraphQLUser(testApp.app);

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_DATE,
      variables: { eventDateId: dateId, input: { name: "Probe" } },
      headers: outsider.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("removeEventDate by a non-member returns FORBIDDEN (not INVALID_INPUT) on an archived event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const { dateId } = await seedArchivedEventWithDate(owner.auth);
    const outsider = await registerGraphQLUser(testApp.app);

    const body = await removeGraphQLEventDate(testApp.app, outsider.auth, {
      eventDateId: dateId,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  async function seedArchivedEventWithDate(
    owner: AuthHeaders,
  ): Promise<{ eventId: string; dateId: string }> {
    const wsId = await createGraphQLWorkspace(testApp.app, owner);
    const { id: eventId } = await createActiveGraphQLEvent(testApp.app, owner, {
      workspaceId: wsId,
    });
    const list = await postGraphQL<{ eventDates: Array<{ id: string }> }>({
      app: testApp.app,
      query: EVENT_DATES_QUERY,
      variables: { eventId },
      headers: owner,
    });
    const dateId = list.data?.eventDates[0]?.id ?? "";
    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: owner,
    });
    expectNoGraphQLErrors(archive);
    return { eventId, dateId };
  }
});

async function createDraftEvent(
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
): Promise<string> {
  const event = await createGraphQLEvent(testApp.app, auth, {
    workspaceId,
    name: "E",
  });
  return event.id;
}
