import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  createActiveGraphQLEvent,
  createGraphQLEvent,
  createGraphQLEventDate,
  insertTestEventMembership,
} from "@test/helpers/events";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { beforeEach, expect, it } from "vitest";

const EVENTS = /* GraphQL */ `
  query E(
    $workspaceSlug: String!
    $filter: EventsFilter
    $sort: EventsSort
    $first: Int
    $after: String
  ) {
    events(
      workspaceSlug: $workspaceSlug
      filter: $filter
      sort: $sort
      first: $first
      after: $after
    ) {
      edges { cursor node { id name status } }
      pageInfo { hasNextPage endCursor }
      totalCount
    }
  }
`;

const slugFor = async (testApp: TestApp, workspaceId: string) => {
  const row = await testApp.repos.workspaces.findById(workspaceId);
  if (!row) throw new Error(`workspace ${workspaceId} missing`);
  return row.slug;
};

describeWithTestApp("events(workspaceSlug, …) connection", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("returns an empty connection (no FORBIDDEN) for a missing workspace slug", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<{
      events: {
        edges: unknown[];
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        totalCount: number;
      };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: { workspaceSlug: "no-such-workspace", first: 25 },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.events.edges).toHaveLength(0);
    expect(body.data?.events.totalCount).toBe(0);
    expect(body.data?.events.pageInfo.hasNextPage).toBe(false);
  });

  it("returns an empty connection (no FORBIDDEN) when viewer lacks workspace membership", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth, "P");
    await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Owner Only Draft",
    });
    const stranger = await registerGraphQLUser(testApp.app);
    const slug = await slugFor(testApp, wsId);

    const body = await postGraphQL<{
      events: {
        edges: unknown[];
        totalCount: number;
      };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: { workspaceSlug: slug, first: 25 },
      headers: stranger.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.events.totalCount).toBe(0);
  });

  it("default filter returns DRAFT + ACTIVE and excludes ARCHIVED", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth, "Mix");
    const slug = await slugFor(testApp, wsId);

    const draft = await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "Draft",
    });
    const active = await createActiveGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "Active",
    });
    const archive = await createActiveGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "Archived",
    });
    await postGraphQL({
      app: testApp.app,
      query: /* GraphQL */ `
        mutation Arch($eventId: ID!) { archiveEvent(eventId: $eventId) { id } }
      `,
      variables: { eventId: archive.id },
      headers: me.auth,
    });

    const body = await postGraphQL<{
      events: {
        edges: Array<{ node: { id: string; status: string } }>;
        totalCount: number;
      };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: { workspaceSlug: slug, first: 25 },
      headers: me.auth,
    });
    const ids = body.data?.events.edges.map((e) => e.node.id) ?? [];
    expect(ids).toContain(draft.id);
    expect(ids).toContain(active.id);
    expect(ids).not.toContain(archive.id);
    expect(body.data?.events.totalCount).toBe(2);
  });

  it("sorts undated events last for DATE DESC", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth, "Sort");
    const slug = await slugFor(testApp, wsId);

    const undated = await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "Undated",
    });
    const dated = await createActiveGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "Dated",
    });

    const body = await postGraphQL<{
      events: {
        edges: Array<{ node: { id: string } }>;
      };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: {
        workspaceSlug: slug,
        first: 25,
        sort: { field: "DATE", direction: "DESC" },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.events.edges.map((e) => e.node.id)).toEqual([
      dated.id,
      undated.id,
    ]);
  });

  it("returns nested event dates ordered by startsAt", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth, "Dates");
    const slug = await slugFor(testApp, wsId);
    const event = await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "Schedule",
    });

    await createGraphQLEventDate(testApp.app, me.auth, {
      eventId: event.id,
      startsAt: "2026-06-02T10:00:00.000Z",
      endsAt: "2026-06-02T11:00:00.000Z",
      name: "Second",
    });
    await createGraphQLEventDate(testApp.app, me.auth, {
      eventId: event.id,
      startsAt: "2026-06-01T10:00:00.000Z",
      endsAt: "2026-06-01T11:00:00.000Z",
      name: "First",
    });

    const body = await postGraphQL<{
      events: {
        edges: Array<{
          node: {
            id: string;
            dates: Array<{ startsAt: string; name: string | null }>;
          };
        }>;
      };
    }>({
      app: testApp.app,
      query: /* GraphQL */ `
        query EventsWithDates($workspaceSlug: String!) {
          events(workspaceSlug: $workspaceSlug, first: 25) {
            edges {
              node {
                id
                dates { startsAt name }
              }
            }
          }
        }
      `,
      variables: { workspaceSlug: slug },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.events.edges[0]?.node.dates.map((d) => d.name)).toEqual([
      "First",
      "Second",
    ]);
  });

  it("scheduleState=UPCOMING returns future-dated events; PAST excludes them", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth, "Sched");
    const slug = await slugFor(testApp, wsId);

    const future = await createActiveGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "Future",
    });

    const upcoming = await postGraphQL<{
      events: { edges: Array<{ node: { id: string } }>; totalCount: number };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: {
        workspaceSlug: slug,
        first: 25,
        filter: { scheduleState: "UPCOMING" },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(upcoming);
    expect(upcoming.data?.events.edges.map((e) => e.node.id)).toEqual([
      future.id,
    ]);

    const past = await postGraphQL<{
      events: { edges: Array<{ node: { id: string } }>; totalCount: number };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: {
        workspaceSlug: slug,
        first: 25,
        filter: { scheduleState: "PAST" },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(past);
    expect(past.data?.events.totalCount).toBe(0);
  });

  it("rejects {status, scheduleState} set together with INVALID_FILTER", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth, "Inv");
    const slug = await slugFor(testApp, wsId);

    const body = await postGraphQL({
      app: testApp.app,
      query: EVENTS,
      variables: {
        workspaceSlug: slug,
        first: 25,
        filter: { status: "ACTIVE", scheduleState: "PAST" },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_FILTER");
  });

  it("rejects invalid pagination and search bounds with INVALID_FILTER", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth, "Bounds");
    const slug = await slugFor(testApp, wsId);

    const invalidFirst = await postGraphQL({
      app: testApp.app,
      query: EVENTS,
      variables: { workspaceSlug: slug, first: 0 },
      headers: me.auth,
    });
    expectGraphQLErrorCode(invalidFirst, "INVALID_FILTER");

    const invalidSearch = await postGraphQL({
      app: testApp.app,
      query: EVENTS,
      variables: {
        workspaceSlug: slug,
        first: 25,
        filter: { search: "x".repeat(121) },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(invalidSearch, "INVALID_FILTER");
  });

  it("filters by per-event event.view: stranger with event-membership on one event sees only that event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth, "F");
    const slug = await slugFor(testApp, wsId);

    const visible = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Visible",
    });
    await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Hidden",
    });

    const db = testApp.getDb();
    const stranger = await registerGraphQLUser(testApp.app);
    const noViewRole = await db
      .insert((await import("@runsheet/database")).roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "NoView",
        permissions: [],
      })
      .returning();
    const noViewRoleId = noViewRole[0]?.id ?? "";
    const strangerMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: stranger.id,
      roleId: noViewRoleId,
    });
    const eventManagerRole = await getSystemRole(db, "event", "event_manager");
    await insertTestEventMembership(db, {
      workspaceId: wsId,
      eventId: visible.id,
      workspaceMembershipId: strangerMembership.id,
      roleId: eventManagerRole.id,
      createdBy: owner.id,
    });

    const body = await postGraphQL<{
      events: {
        edges: Array<{ node: { id: string } }>;
        totalCount: number;
      };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: { workspaceSlug: slug, first: 25 },
      headers: stranger.auth,
    });
    const ids = body.data?.events.edges.map((e) => e.node.id) ?? [];
    expect(ids).toEqual([visible.id]);
    expect(body.data?.events.totalCount).toBe(1);
  });

  it("totalCount reflects the full filtered slice, not the current page", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth, "P3");
    const slug = await slugFor(testApp, wsId);
    await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "A",
    });
    await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "B",
    });
    await createGraphQLEvent(testApp.app, me.auth, {
      workspaceId: wsId,
      name: "C",
    });

    const page1 = await postGraphQL<{
      events: {
        edges: Array<{ cursor: string; node: { id: string } }>;
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        totalCount: number;
      };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: { workspaceSlug: slug, first: 1 },
      headers: me.auth,
    });
    expect(page1.data?.events.totalCount).toBe(3);
    expect(page1.data?.events.edges).toHaveLength(1);
    expect(page1.data?.events.pageInfo.hasNextPage).toBe(true);

    const page2 = await postGraphQL<{
      events: {
        edges: Array<{ cursor: string; node: { id: string } }>;
        pageInfo: { hasNextPage: boolean };
        totalCount: number;
      };
    }>({
      app: testApp.app,
      query: EVENTS,
      variables: {
        workspaceSlug: slug,
        first: 1,
        after: page1.data?.events.pageInfo.endCursor,
      },
      headers: me.auth,
    });
    expect(page2.data?.events.totalCount).toBe(3);
    expect(page2.data?.events.edges).toHaveLength(1);
    expect(page1.data?.events.edges[0]?.node.id).not.toBe(
      page2.data?.events.edges[0]?.node.id,
    );
  });
});
