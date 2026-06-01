import { activityLog, eventMemberships } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

const CREATE_EVENT_DATE = /* GraphQL */ `
  mutation CED($eventId: ID!, $input: CreateEventDateInput!) {
    createEventDate(eventId: $eventId, input: $input) { id }
  }
`;

const ACTIVATE_EVENT = /* GraphQL */ `
  mutation AE($eventId: ID!) { activateEvent(eventId: $eventId) { id } }
`;

const ARCHIVE_EVENT = /* GraphQL */ `
  mutation ArE($eventId: ID!) {
    archiveEvent(eventId: $eventId) { id status }
  }
`;

const DELETE_EVENT = /* GraphQL */ `
  mutation SE($eventId: ID!) { deleteEvent(eventId: $eventId) { id } }
`;

const GRANT_MEMBERSHIP = /* GraphQL */ `
  mutation GM($input: GrantEventMembershipInput!) {
    grantEventMembership(input: $input) { id event { id } role { id name } }
  }
`;

const GRANT_MEMBERSHIP_WITH_EVENT_STATE = /* GraphQL */ `
  mutation GMS($input: GrantEventMembershipInput!) {
    grantEventMembership(input: $input) {
      id
      event { id scheduleState }
    }
  }
`;

const REVOKE_MEMBERSHIP = /* GraphQL */ `
  mutation RM($eventMembershipId: ID!) {
    revokeEventMembership(eventMembershipId: $eventMembershipId)
  }
`;

const EVENTS_QUERY = /* GraphQL */ `
  query Events($workspaceSlug: String!) {
    events(workspaceSlug: $workspaceSlug, first: 100) {
      edges { node { id } }
    }
  }
`;

const EVENT_QUERY = /* GraphQL */ `
  query EventQ($id: ID!) {
    event(id: $id) { id }
  }
`;

const EVENT_MEMBERSHIPS_QUERY = /* GraphQL */ `
  query EventMembershipsQ($workspaceId: ID!, $filter: EventMembershipFilter!) {
    eventMemberships(workspaceId: $workspaceId, filter: $filter) {
      id
      workspaceMember { id }
      role { id }
    }
  }
`;

const iso = (offsetMs: number) => new Date(Date.now() + offsetMs).toISOString();
const HOUR = 60 * 60_000;

describeWithTestApp("event membership resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("grantEventMembership with workspace-scoped role is rejected", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    await activateEventForTest(testApp, me.auth, eventId);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWorkspaceRole.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerWorkspaceRole.id,
          eventId,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("grantEventMembership with removed workspace membership is rejected", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    await activateEventForTest(testApp, me.auth, eventId);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWorkspaceRole.id,
      status: "removed",
      removedAt: new Date(),
    });
    const viewerEventRole = await getSystemRole(db, "event", "viewer");

    const body = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerEventRole.id,
          eventId,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("grantEventMembership with cross-workspace membership is rejected", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsAId = await createProGraphQLWorkspace(testApp, me.auth, "WSA");
    const wsBId = await createProGraphQLWorkspace(testApp, me.auth, "WSB");
    const eventA = await createDraftEvent(testApp, me.auth, wsAId);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const otherMembershipInB = await insertTestMembership(db, {
      workspaceId: wsBId,
      userId: other.id,
      roleId: viewerWorkspaceRole.id,
    });
    const viewerEventRole = await getSystemRole(db, "event", "viewer");

    const body = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembershipInB.id,
          roleId: viewerEventRole.id,
          eventId: eventA,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("grantEventMembership on deleted event returns NOT_FOUND", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    const db = testApp.getDb();

    await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });

    const other = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWorkspaceRole.id,
    });
    const viewerEventRole = await getSystemRole(db, "event", "viewer");

    const body = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerEventRole.id,
          eventId,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "NOT_FOUND");
  });

  it("duplicate grant raises CONFLICT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWorkspaceRole.id,
    });
    const viewerEventRole = await getSystemRole(db, "event", "viewer");

    const first = await postGraphQL<{ grantEventMembership: { id: string } }>({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerEventRole.id,
          eventId,
        },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(first);
    expect(first.data?.grantEventMembership.id).toBeTruthy();

    const second = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerEventRole.id,
          eventId,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(second, "CONFLICT");
  });

  it("event membership event field derives scheduleState", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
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
    await postGraphQL({
      app: testApp.app,
      query: ACTIVATE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });

    const db = testApp.getDb();
    const other = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWorkspaceRole.id,
    });
    const viewerEventRole = await getSystemRole(db, "event", "viewer");

    const body = await postGraphQL<{
      grantEventMembership: {
        event: { id: string; scheduleState: string | null };
      };
    }>({
      app: testApp.app,
      query: GRANT_MEMBERSHIP_WITH_EVENT_STATE,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerEventRole.id,
          eventId,
        },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.grantEventMembership.event).toEqual({
      id: eventId,
      scheduleState: "UPCOMING",
    });
  });

  it("granted event membership confers event.view on that event only", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventX = await createDraftEvent(testApp, owner.auth, wsId);
    const eventY = await createDraftEvent(testApp, owner.auth, wsId);
    const db = testApp.getDb();

    const stranger = await registerGraphQLUser(testApp.app);
    const eventCreator = await getSystemRole(db, "workspace", "event_creator");
    const strangerMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: stranger.id,
      roleId: eventCreator.id,
    });
    const viewerEventRole = await getSystemRole(db, "event", "viewer");

    await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: strangerMembership.id,
          roleId: viewerEventRole.id,
          eventId: eventX,
        },
      },
      headers: owner.auth,
    });

    const xResponse = await postGraphQL<{ event: { id: string } | null }>({
      app: testApp.app,
      query: EVENT_QUERY,
      variables: { id: eventX },
      headers: stranger.auth,
    });
    expect(xResponse.data?.event?.id).toBe(eventX);

    const yResponse = await postGraphQL({
      app: testApp.app,
      query: EVENT_QUERY,
      variables: { id: eventY },
      headers: stranger.auth,
    });
    expectGraphQLErrorCode(yResponse, "FORBIDDEN");
  });

  it("eventMemberships filtered by event requires event.members.manage", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventId = await createDraftEvent(testApp, owner.auth, wsId);
    const db = testApp.getDb();

    const manager = await registerGraphQLUser(testApp.app);
    const eventCreator = await getSystemRole(db, "workspace", "event_creator");
    const managerMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: manager.id,
      roleId: eventCreator.id,
    });
    const managerEventRole = await getSystemRole(db, "event", "event_manager");

    const granted = await postGraphQL<{
      grantEventMembership: { id: string };
    }>({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: managerMembership.id,
          roleId: managerEventRole.id,
          eventId,
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(granted);

    const body = await postGraphQL<{
      eventMemberships: Array<{
        id: string;
        workspaceMember: { id: string };
        role: { id: string };
      }>;
    }>({
      app: testApp.app,
      query: EVENT_MEMBERSHIPS_QUERY,
      variables: { workspaceId: wsId, filter: { eventId } },
      headers: manager.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.eventMemberships).toEqual([
      {
        id: granted.data?.grantEventMembership.id,
        workspaceMember: { id: managerMembership.id },
        role: { id: managerEventRole.id },
      },
    ]);
  });

  it("eventMemberships filtered by event rejects users with event.view only", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventId = await createDraftEvent(testApp, owner.auth, wsId);
    const db = testApp.getDb();

    const viewer = await registerGraphQLUser(testApp.app);
    const eventCreator = await getSystemRole(db, "workspace", "event_creator");
    const viewerMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: viewer.id,
      roleId: eventCreator.id,
    });
    const viewerEventRole = await getSystemRole(db, "event", "viewer");
    const granted = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: viewerMembership.id,
          roleId: viewerEventRole.id,
          eventId,
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(granted);

    const body = await postGraphQL({
      app: testApp.app,
      query: EVENT_MEMBERSHIPS_QUERY,
      variables: { workspaceId: wsId, filter: { eventId } },
      headers: viewer.auth,
    });

    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("event-membership role without event.view does not surface the event in events()", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventX = await createDraftEvent(testApp, owner.auth, wsId);
    const db = testApp.getDb();

    const stranger = await registerGraphQLUser(testApp.app);
    const eventCreator = await getSystemRole(db, "workspace", "event_creator");
    const strangerMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: stranger.id,
      roleId: eventCreator.id,
    });

    // Custom event role that does NOT include event.view.
    const noViewRoleRows = await db
      .insert((await import("@runsheet/database")).roles)
      .values({
        workspaceId: wsId,
        scope: "event",
        key: null,
        name: "No View",
        description: null,
        permissions: ["event.activity.view"],
        isSystem: false,
      })
      .returning();
    const noViewRoleId = noViewRoleRows[0]?.id ?? "";

    await db.insert(eventMemberships).values({
      workspaceId: wsId,
      eventId: eventX,
      workspaceMembershipId: strangerMembership.id,
      roleId: noViewRoleId,
      createdBy: owner.id,
    });

    const ws = await testApp.repos.workspaces.findById(wsId);
    const body = await postGraphQL<{
      events: { edges: Array<{ node: { id: string } }> };
    }>({
      app: testApp.app,
      query: EVENTS_QUERY,
      variables: { workspaceSlug: ws?.slug ?? "" },
      headers: stranger.auth,
    });
    expect(body.data?.events.edges.map((e) => e.node.id)).toEqual([]);
  });

  it("revokeEventMembership removes the row and writes activity", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerWs = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWs.id,
    });
    const viewerEv = await getSystemRole(db, "event", "viewer");

    const granted = await postGraphQL<{
      grantEventMembership: { id: string };
    }>({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerEv.id,
          eventId,
        },
      },
      headers: me.auth,
    });
    const grantedId = granted.data?.grantEventMembership.id ?? "";

    const revoke = await postGraphQL<{ revokeEventMembership: string }>({
      app: testApp.app,
      query: REVOKE_MEMBERSHIP,
      variables: { eventMembershipId: grantedId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(revoke);

    const remaining = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.id, grantedId));
    expect(remaining).toHaveLength(0);

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "event.membership_revoked"),
        ),
      );
    expect(activities).toHaveLength(1);
  });

  it("grantEventMembership on an archived event rejects with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerWs = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWs.id,
    });
    const viewerEv = await getSystemRole(db, "event", "viewer");
    await activateEventForTest(testApp, me.auth, eventId);

    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(archive);

    const body = await postGraphQL({
      app: testApp.app,
      query: GRANT_MEMBERSHIP,
      variables: {
        input: {
          workspaceMembershipId: otherMembership.id,
          roleId: viewerEv.id,
          eventId,
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("revokeEventMembership on an archived event rejects with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, me.auth, wsId);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerWs = await getSystemRole(db, "workspace", "viewer");
    const otherMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerWs.id,
    });
    const viewerEv = await getSystemRole(db, "event", "viewer");
    await activateEventForTest(testApp, me.auth, eventId);

    const granted = await postGraphQL<{ grantEventMembership: { id: string } }>(
      {
        app: testApp.app,
        query: GRANT_MEMBERSHIP,
        variables: {
          input: {
            workspaceMembershipId: otherMembership.id,
            roleId: viewerEv.id,
            eventId,
          },
        },
        headers: me.auth,
      },
    );
    const grantedId = granted.data?.grantEventMembership.id ?? "";

    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(archive);

    const body = await postGraphQL({
      app: testApp.app,
      query: REVOKE_MEMBERSHIP,
      variables: { eventMembershipId: grantedId },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });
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

async function activateEventForTest(
  testApp: TestApp,
  auth: AuthHeaders,
  eventId: string,
): Promise<void> {
  const date = await postGraphQL({
    app: testApp.app,
    query: CREATE_EVENT_DATE,
    variables: {
      eventId,
      input: { startsAt: iso(1 * HOUR), endsAt: iso(2 * HOUR) },
    },
    headers: auth,
  });
  expectNoGraphQLErrors(date);
  const active = await postGraphQL({
    app: testApp.app,
    query: ACTIVATE_EVENT,
    variables: { eventId },
    headers: auth,
  });
  expectNoGraphQLErrors(active);
}
