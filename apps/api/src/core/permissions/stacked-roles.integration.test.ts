import { eventMemberships } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  createActiveGraphQLEvent,
  createGraphQLEvent,
  grantGraphQLEventMembership,
  insertTestEventMembership,
} from "@test/helpers/events";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const EVENTS_QUERY = /* GraphQL */ `
  query Events($workspaceSlug: String!) {
    events(workspaceSlug: $workspaceSlug, first: 100) {
      edges { node { id } }
    }
  }
`;

const EVENT_QUERY = /* GraphQL */ `
  query EventQ($id: ID!) {
    event(id: $id) { id permissions }
  }
`;

const UPDATE_EVENT_MUTATION = /* GraphQL */ `
  mutation UpdateEvent($eventId: ID!, $input: UpdateEventInput!) {
    updateEvent(eventId: $eventId, input: $input) { id name }
  }
`;

const CREATE_ROLE_MUTATION = /* GraphQL */ `
  mutation CreateRole($workspaceId: ID!, $input: CreateRoleInput!) {
    createRole(workspaceId: $workspaceId, input: $input) {
      id scope permissions { key }
    }
  }
`;

const GRANT_MUTATION = /* GraphQL */ `
  mutation Grant($input: GrantEventMembershipInput!) {
    grantEventMembership(input: $input) { id }
  }
`;

describeWithTestApp("stacked roles authorization", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("Admin workspace role grants update on every event without any event memberships", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventX = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Event X",
    });
    const eventY = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Event Y",
    });

    const db = testApp.getDb();
    const admin = await registerGraphQLUser(testApp.app);
    const adminRole = await getSystemRole(db, "workspace", "admin");
    const adminMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: admin.id,
      roleId: adminRole.id,
    });

    const listed = await postGraphQL<{
      events: { edges: Array<{ node: { id: string } }> };
    }>({
      app: testApp.app,
      query: EVENTS_QUERY,
      variables: { workspaceSlug: await slugForWorkspace(testApp, wsId) },
      headers: admin.auth,
    });
    const ids = listed.data?.events.edges.map((e) => e.node.id) ?? [];
    expect(ids).toContain(eventX.id);
    expect(ids).toContain(eventY.id);

    const updateX = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_MUTATION,
      variables: { eventId: eventX.id, input: { name: "Renamed X" } },
      headers: admin.auth,
    });
    expectNoGraphQLErrors(updateX);
    const updateY = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_MUTATION,
      variables: { eventId: eventY.id, input: { name: "Renamed Y" } },
      headers: admin.auth,
    });
    expectNoGraphQLErrors(updateY);

    const memberships = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, adminMembership.id));
    expect(memberships).toHaveLength(0);
  });

  it("Viewer + event_manager on X gives access only to X", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventX = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "X",
    });
    const eventY = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Y",
    });

    const db = testApp.getDb();
    const member = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const memberMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: viewerWorkspaceRole.id,
    });
    const eventManagerRole = await getSystemRole(db, "event", "event_manager");
    await insertTestEventMembership(db, {
      workspaceId: wsId,
      eventId: eventX.id,
      workspaceMembershipId: memberMembership.id,
      roleId: eventManagerRole.id,
      createdBy: owner.id,
    });

    const listed = await postGraphQL<{
      events: { edges: Array<{ node: { id: string } }> };
    }>({
      app: testApp.app,
      query: EVENTS_QUERY,
      variables: { workspaceSlug: await slugForWorkspace(testApp, wsId) },
      headers: member.auth,
    });
    const ids = listed.data?.events.edges.map((e) => e.node.id) ?? [];
    expect(ids).toContain(eventX.id);
    expect(ids).not.toContain(eventY.id);

    const updateX = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_MUTATION,
      variables: { eventId: eventX.id, input: { name: "X2" } },
      headers: member.auth,
    });
    expectNoGraphQLErrors(updateX);

    const updateY = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_MUTATION,
      variables: { eventId: eventY.id, input: { name: "Y2" } },
      headers: member.auth,
    });
    expect(updateY.errors).toBeDefined();

    const eventXBody = await postGraphQL<{
      event: { id: string; permissions: string[] } | null;
    }>({
      app: testApp.app,
      query: EVENT_QUERY,
      variables: { id: eventX.id },
      headers: member.auth,
    });
    expectNoGraphQLErrors(eventXBody);
    expect(eventXBody.data?.event?.permissions).toContain("event.update");
  });

  it("multiple event roles on the same event union their permissions", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventX = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "X",
    });
    const eventY = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Y",
    });

    const roleA = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "EVENT",
          name: "View Only",
          permissionKeys: ["event.view"],
        },
      },
      headers: owner.auth,
    });
    const roleAId = roleA.data?.createRole.id ?? "";
    expect(roleAId).toBeTruthy();

    const roleB = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "EVENT",
          name: "Update Only",
          permissionKeys: ["event.update", "event.settings.manage"],
        },
      },
      headers: owner.auth,
    });
    const roleBId = roleB.data?.createRole.id ?? "";
    expect(roleBId).toBeTruthy();

    const db = testApp.getDb();
    const member = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const memberMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: viewerWorkspaceRole.id,
    });

    await grantGraphQLEventMembership(testApp.app, owner.auth, {
      eventId: eventX.id,
      workspaceMembershipId: memberMembership.id,
      roleId: roleAId,
    });
    await grantGraphQLEventMembership(testApp.app, owner.auth, {
      eventId: eventX.id,
      workspaceMembershipId: memberMembership.id,
      roleId: roleBId,
    });

    const viewX = await postGraphQL<{ event: { id: string } | null }>({
      app: testApp.app,
      query: EVENT_QUERY,
      variables: { id: eventX.id },
      headers: member.auth,
    });
    expect(viewX.data?.event?.id).toBe(eventX.id);

    const updateX = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_MUTATION,
      variables: { eventId: eventX.id, input: { name: "X-renamed" } },
      headers: member.auth,
    });
    expectNoGraphQLErrors(updateX);

    const viewY = await postGraphQL({
      app: testApp.app,
      query: EVENT_QUERY,
      variables: { id: eventY.id },
      headers: member.auth,
    });
    expect(viewY.errors).toBeDefined();
  });

  it("event_creator can create events but is not auto-granted view on them", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);

    const db = testApp.getDb();
    const creator = await registerGraphQLUser(testApp.app);
    const eventCreatorRole = await getSystemRole(
      db,
      "workspace",
      "event_creator",
    );
    const creatorMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: creator.id,
      roleId: eventCreatorRole.id,
    });

    const created = await createGraphQLEvent(testApp.app, creator.auth, {
      workspaceId: wsId,
      name: "By creator",
    });

    const membershipsForCreator = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, creatorMembership.id));
    expect(membershipsForCreator).toHaveLength(0);

    const listed = await postGraphQL<{
      events: { edges: Array<{ node: { id: string } }> };
    }>({
      app: testApp.app,
      query: EVENTS_QUERY,
      variables: { workspaceSlug: await slugForWorkspace(testApp, wsId) },
      headers: creator.auth,
    });
    expect(listed.data?.events.edges.map((e) => e.node.id) ?? []).not.toContain(
      created.id,
    );

    const direct = await postGraphQL({
      app: testApp.app,
      query: EVENT_QUERY,
      variables: { id: created.id },
      headers: creator.auth,
    });
    expect(direct.errors).toBeDefined();
  });

  it("grantEventMembership negative paths reject in one suite", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsA = await createProGraphQLWorkspace(testApp, owner.auth, "A");
    const wsB = await createProGraphQLWorkspace(testApp, owner.auth, "B");
    const eventA = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsA,
      name: "EA",
    });

    const db = testApp.getDb();
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const viewerEventRole = await getSystemRole(db, "event", "viewer");
    const eventManagerRole = await getSystemRole(db, "event", "event_manager");

    const stranger = await registerGraphQLUser(testApp.app);
    const strangerMembershipB = await insertTestMembership(db, {
      workspaceId: wsB,
      userId: stranger.id,
      roleId: viewerWorkspaceRole.id,
    });
    const removed = await registerGraphQLUser(testApp.app);
    const removedMembershipA = await insertTestMembership(db, {
      workspaceId: wsA,
      userId: removed.id,
      roleId: viewerWorkspaceRole.id,
      status: "removed",
      removedAt: new Date(),
    });
    const valid = await registerGraphQLUser(testApp.app);
    const validMembershipA = await insertTestMembership(db, {
      workspaceId: wsA,
      userId: valid.id,
      roleId: viewerWorkspaceRole.id,
    });

    // Workspace-scoped role rejected.
    const wsRoleAttempt = await postGraphQL({
      app: testApp.app,
      query: GRANT_MUTATION,
      variables: {
        input: {
          workspaceMembershipId: validMembershipA.id,
          roleId: viewerWorkspaceRole.id,
          eventId: eventA.id,
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(wsRoleAttempt, "INVALID_INPUT");

    // Cross-workspace membership rejected.
    const crossWsAttempt = await postGraphQL({
      app: testApp.app,
      query: GRANT_MUTATION,
      variables: {
        input: {
          workspaceMembershipId: strangerMembershipB.id,
          roleId: viewerEventRole.id,
          eventId: eventA.id,
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(crossWsAttempt, "INVALID_INPUT");

    // Removed workspace membership rejected.
    const removedAttempt = await postGraphQL({
      app: testApp.app,
      query: GRANT_MUTATION,
      variables: {
        input: {
          workspaceMembershipId: removedMembershipA.id,
          roleId: viewerEventRole.id,
          eventId: eventA.id,
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(removedAttempt, "INVALID_INPUT");

    // Duplicate grant rejected.
    const first = await postGraphQL<{ grantEventMembership: { id: string } }>({
      app: testApp.app,
      query: GRANT_MUTATION,
      variables: {
        input: {
          workspaceMembershipId: validMembershipA.id,
          roleId: eventManagerRole.id,
          eventId: eventA.id,
        },
      },
      headers: owner.auth,
    });
    expect(first.data?.grantEventMembership.id).toBeTruthy();
    const second = await postGraphQL({
      app: testApp.app,
      query: GRANT_MUTATION,
      variables: {
        input: {
          workspaceMembershipId: validMembershipA.id,
          roleId: eventManagerRole.id,
          eventId: eventA.id,
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(second, "CONFLICT");
  });
});

async function slugForWorkspace(
  testApp: TestApp,
  workspaceId: string,
): Promise<string> {
  const row = await testApp.repos.workspaces.findById(workspaceId);
  if (!row) throw new Error(`workspace ${workspaceId} missing`);
  return row.slug;
}
