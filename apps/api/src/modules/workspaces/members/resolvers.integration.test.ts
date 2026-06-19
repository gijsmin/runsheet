import {
  activityLog,
  eventMemberships,
  events,
  roles,
  workspaceMemberships,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const WORKSPACE_MEMBERS = /* GraphQL */ `
  query WM($workspaceId: ID!, $status: [WorkspaceMembershipStatus!]) {
    workspaceMembers(workspaceId: $workspaceId, status: $status) {
      id status user { id }
    }
  }
`;

const UPDATE_MEMBER_ROLE = /* GraphQL */ `
  mutation UMR($memberId: ID!, $roleId: ID!) {
    updateWorkspaceMemberRole(memberId: $memberId, roleId: $roleId) {
      id role { id name }
    }
  }
`;

const REMOVE_MEMBER = /* GraphQL */ `
  mutation RM($memberId: ID!) {
    removeWorkspaceMember(memberId: $memberId) { id status }
  }
`;

const UPDATE_MEMBER = /* GraphQL */ `
  mutation UM($memberId: ID!, $input: UpdateWorkspaceMemberInput!) {
    updateWorkspaceMember(memberId: $memberId, input: $input) { id title }
  }
`;

describeWithTestApp("member resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("workspaceMembers(status: [REMOVED]) returns only removed members", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const other = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: other.id,
      roleId: viewerRole.id,
      status: "removed",
      removedAt: new Date(),
    });

    const body = await postGraphQL<{
      workspaceMembers: Array<{ status: string }>;
    }>({
      app: testApp.app,
      query: WORKSPACE_MEMBERS,
      variables: { workspaceId: wsId, status: ["REMOVED"] },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.workspaceMembers).toHaveLength(1);
    expect(body.data?.workspaceMembers[0]?.status).toBe("REMOVED");
  });

  it("updateWorkspaceMemberRole demoting the last Owner is FORBIDDEN", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const memberships = await db
      .select()
      .from(workspaceMemberships)
      .where(eq(workspaceMemberships.workspaceId, wsId));
    const myMembershipId = memberships[0]?.id ?? "";

    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_MEMBER_ROLE,
      variables: { memberId: myMembershipId, roleId: viewerRole.id },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("non-Owner caller targeting an Owner is FORBIDDEN", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const admin = await registerGraphQLUser(testApp.app);
    const adminRole = await getSystemRole(db, "workspace", "admin");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: admin.id,
      roleId: adminRole.id,
    });

    const ownerMembership = await db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, wsId),
          eq(workspaceMemberships.userId, owner.id),
        ),
      );
    const ownerMembershipId = ownerMembership[0]?.id ?? "";

    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_MEMBER_ROLE,
      variables: {
        memberId: ownerMembershipId,
        roleId: viewerRole.id,
      },
      headers: admin.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("updateWorkspaceMemberRole targeting self is FORBIDDEN", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const admin = await registerGraphQLUser(testApp.app);
    const adminRole = await getSystemRole(db, "workspace", "admin");
    const adminMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: admin.id,
      roleId: adminRole.id,
    });
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_MEMBER_ROLE,
      variables: {
        memberId: adminMembership.id,
        roleId: viewerRole.id,
      },
      headers: admin.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("non-Owner caller cannot assign a custom role with role-management permissions", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const admin = await registerGraphQLUser(testApp.app);
    const adminRole = await getSystemRole(db, "workspace", "admin");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: admin.id,
      roleId: adminRole.id,
    });
    const target = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const targetMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: target.id,
      roleId: viewerRole.id,
    });
    const privilegedRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "Role Manager",
        permissions: ["workspace.view", "workspace.roles.create"],
      })
      .returning()
      .then(([row]) => row);
    if (!privilegedRole) throw new Error("missing privileged role");

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_MEMBER_ROLE,
      variables: {
        memberId: targetMembership.id,
        roleId: privilegedRole.id,
      },
      headers: admin.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("updateWorkspaceMember sets and clears a member's title", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const target = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const targetMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: target.id,
      roleId: viewerRole.id,
    });

    const set = await postGraphQL<{
      updateWorkspaceMember: { id: string; title: string | null };
    }>({
      app: testApp.app,
      query: UPDATE_MEMBER,
      variables: {
        memberId: targetMembership.id,
        input: { title: "  Production  " },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(set);
    expect(set.data?.updateWorkspaceMember.title).toBe("Production");

    const cleared = await postGraphQL<{
      updateWorkspaceMember: { title: string | null };
    }>({
      app: testApp.app,
      query: UPDATE_MEMBER,
      variables: { memberId: targetMembership.id, input: { title: "" } },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(cleared);
    expect(cleared.data?.updateWorkspaceMember.title).toBeNull();
  });

  it("updateWorkspaceMember rejects an over-length title with INVALID_INPUT", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();
    const target = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const targetMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: target.id,
      roleId: viewerRole.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_MEMBER,
      variables: {
        memberId: targetMembership.id,
        input: { title: "A".repeat(81) },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("updateWorkspaceMember without workspace.members.update is FORBIDDEN", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const viewer = await registerGraphQLUser(testApp.app);
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: viewer.id,
      roleId: viewerRole.id,
    });
    const target = await registerGraphQLUser(testApp.app);
    const targetMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: target.id,
      roleId: viewerRole.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_MEMBER,
      variables: { memberId: targetMembership.id, input: { title: "X" } },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("updateWorkspaceMember across workspaces is rejected (NOT_FOUND for outsiders)", async () => {
    const ownerA = await registerGraphQLUser(testApp.app);
    const wsA = await createGraphQLWorkspace(testApp.app, ownerA.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const target = await registerGraphQLUser(testApp.app);
    const targetMembership = await insertTestMembership(db, {
      workspaceId: wsA,
      userId: target.id,
      roleId: viewerRole.id,
    });

    // A caller who owns a different workspace has no membership in workspace A.
    const ownerB = await registerGraphQLUser(testApp.app);
    await createGraphQLWorkspace(testApp.app, ownerB.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_MEMBER,
      variables: { memberId: targetMembership.id, input: { title: "X" } },
      headers: ownerB.auth,
    });
    // An outsider can't see the target workspace, so the membership reads as
    // not found rather than leaking its existence.
    expectGraphQLErrorCode(body, "NOT_FOUND");
  });

  it("removeWorkspaceMember targeting self is FORBIDDEN", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const memberships = await db
      .select()
      .from(workspaceMemberships)
      .where(eq(workspaceMemberships.workspaceId, wsId));
    const myMembershipId = memberships[0]?.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: REMOVE_MEMBER,
      variables: { memberId: myMembershipId },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("removeWorkspaceMember cascades event memberships and writes activity row", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const admin = await registerGraphQLUser(testApp.app);
    const adminRole = await getSystemRole(db, "workspace", "admin");
    const adminMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: admin.id,
      roleId: adminRole.id,
    });

    const eventRole = await getSystemRole(db, "event", "event_manager");

    const event = await db
      .insert(events)
      .values({
        workspaceId: wsId,
        name: "Show",
        slug: "show",
        timezone: "Europe/Amsterdam",
        status: "draft",
      })
      .returning();
    const eventId = event[0]?.id ?? "";

    await db.insert(eventMemberships).values({
      workspaceId: wsId,
      eventId,
      workspaceMembershipId: adminMembership.id,
      roleId: eventRole.id,
    });

    const body = await postGraphQL<{
      removeWorkspaceMember: { id: string; status: string };
    }>({
      app: testApp.app,
      query: REMOVE_MEMBER,
      variables: { memberId: adminMembership.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.removeWorkspaceMember.status).toBe("REMOVED");

    // Membership marked removed
    const refreshed = await db
      .select()
      .from(workspaceMemberships)
      .where(eq(workspaceMemberships.id, adminMembership.id));
    expect(refreshed[0]?.status).toBe("removed");
    expect(refreshed[0]?.removedAt).not.toBeNull();

    // Cascade: no event memberships left for that membership
    const remainingEM = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, adminMembership.id));
    expect(remainingEM).toHaveLength(0);

    // Activity row written
    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.member_removed"),
        ),
      );
    expect(activities).toHaveLength(1);
    expect(activities[0]?.targetId).toBe(adminMembership.id);
  });
});
