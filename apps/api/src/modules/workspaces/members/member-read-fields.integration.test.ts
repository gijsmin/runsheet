import { randomUUID } from "node:crypto";
import { activityLog, roles, users } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { expectNoSensitiveActivityMetadata } from "@test/helpers/activity";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLEvent,
  insertTestEventMembership,
} from "@test/helpers/events";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const MEMBER_READ_FIELDS = /* GraphQL */ `
  query MemberReadFields($workspaceId: ID!) {
    workspaceMembers(workspaceId: $workspaceId) {
      id
      user { id email }
      eventAccessSummary {
        allEvents
        specificEventCount
      }
      eventMemberships {
        id
        event { id }
        role { id }
      }
      activity(first: 10) {
        totalCount
        pageInfo { hasNextPage endCursor }
        edges {
          cursor
          node {
            id
            type
            eventId
            targetType
            targetId
            metadata
            actorUser { id email }
          }
        }
      }
    }
  }
`;

const WORKSPACE_MEMBER_QUERY = /* GraphQL */ `
  query WorkspaceMemberById(
    $workspaceId: ID!
    $memberId: ID!
    $filter: WorkspaceMemberActivityFilterInput
  ) {
    workspaceMember(workspaceId: $workspaceId, memberId: $memberId) {
      id
      user { id email }
      activity(first: 10, filter: $filter) {
        totalCount
        edges {
          node {
            id
            type
            eventId
            summary
            actorLabel
            event { id name }
          }
        }
      }
    }
  }
`;

describeWithTestApp("WorkspaceMember read fields", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("returns batched event access summaries and event memberships without cross-workspace leakage", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const targetUser = await registerGraphQLUser(testApp.app);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const targetMembership = await insertTestMembership(db, {
      workspaceId,
      userId: targetUser.id,
      roleId: workspaceViewerRole.id,
    });

    const visibleEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Visible Event",
    });
    const visibleEventMembership = await insertTestEventMembership(db, {
      workspaceId,
      eventId: visibleEvent.id,
      workspaceMembershipId: targetMembership.id,
      roleId: eventViewerRole.id,
      createdBy: owner.id,
    });

    const otherWorkspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Other Workspace",
    );
    const otherEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: otherWorkspaceId,
      name: "Other Event",
    });
    await insertTestEventMembership(db, {
      workspaceId: otherWorkspaceId,
      eventId: otherEvent.id,
      workspaceMembershipId: targetMembership.id,
      roleId: eventViewerRole.id,
      createdBy: owner.id,
    });

    const body = await postGraphQL<MemberReadFieldsResponse>({
      app: testApp.app,
      query: MEMBER_READ_FIELDS,
      variables: { workspaceId },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    const targetRow = body.data?.workspaceMembers.find(
      (member) => member.id === targetMembership.id,
    );
    expect(targetRow?.eventAccessSummary).toEqual({
      allEvents: false,
      specificEventCount: 1,
    });
    expect(targetRow?.eventMemberships).toHaveLength(1);
    expect(targetRow?.eventMemberships[0]?.id).toBe(visibleEventMembership.id);
    expect(targetRow?.eventMemberships[0]?.event.id).toBe(visibleEvent.id);

    const ownerRow = body.data?.workspaceMembers.find(
      (member) => member.user.id === owner.id,
    );
    expect(ownerRow?.eventAccessSummary.allEvents).toBe(true);
  });

  it("returns member activity rows matching the inclusion rule and hides sensitive metadata", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const targetUser = await registerGraphQLUser(testApp.app);
    const targetEmail = await loadUserEmail(testApp, targetUser.id);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const targetMembership = await insertTestMembership(db, {
      workspaceId,
      userId: targetUser.id,
      roleId: workspaceViewerRole.id,
    });
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Activity Event",
    });
    const eventMembership = await insertTestEventMembership(db, {
      workspaceId,
      eventId: event.id,
      workspaceMembershipId: targetMembership.id,
      roleId: eventViewerRole.id,
      createdBy: owner.id,
    });

    await db.insert(activityLog).values([
      {
        workspaceId,
        actorType: "user",
        actorUserId: targetUser.id,
        type: "workspace.updated",
        summary: "",
        targetType: "workspace",
        targetId: workspaceId,
        metadata: { field: "name" },
      },
      {
        workspaceId,
        actorType: "user",
        actorUserId: owner.id,
        type: "workspace.member_removed",
        summary: "",
        targetType: "workspace_member",
        targetId: targetMembership.id,
        metadata: {},
      },
      {
        workspaceId,
        actorType: "user",
        actorUserId: owner.id,
        type: "workspace.member_invited",
        summary: "",
        targetType: "workspace_invitation",
        targetId: randomUUID(),
        metadata: { email: targetEmail, role_id: workspaceViewerRole.id },
      },
      {
        workspaceId,
        eventId: event.id,
        actorType: "user",
        actorUserId: owner.id,
        type: "event.membership_granted",
        summary: "",
        targetType: "event_membership",
        targetId: eventMembership.id,
        metadata: {
          event_id: event.id,
          role_id: eventViewerRole.id,
          workspace_membership_id: targetMembership.id,
        },
      },
    ]);

    const otherWorkspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Other Activity Workspace",
    );
    await db.insert(activityLog).values({
      workspaceId: otherWorkspaceId,
      actorType: "user",
      actorUserId: targetUser.id,
      type: "workspace.updated",
      summary: "",
      targetType: "workspace",
      targetId: otherWorkspaceId,
      metadata: {},
    });

    const body = await postGraphQL<MemberReadFieldsResponse>({
      app: testApp.app,
      query: MEMBER_READ_FIELDS,
      variables: { workspaceId },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    const targetRow = body.data?.workspaceMembers.find(
      (member) => member.id === targetMembership.id,
    );
    const activityEdges = targetRow?.activity.edges ?? [];

    expect(targetRow?.activity.totalCount).toBe(4);
    expect(activityEdges.map((edge) => edge.node.type).sort()).toEqual([
      "event.membership_granted",
      "workspace.member_invited",
      "workspace.member_removed",
      "workspace.updated",
    ]);
    expect(activityEdges.every((edge) => edge.cursor.length > 0)).toBe(true);
    expectNoSensitiveActivityMetadata(activityEdges.map((edge) => edge.node));
  });

  it("loads one workspace member by id and applies server-side member activity filters", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const targetUser = await registerGraphQLUser(testApp.app);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const targetMembership = await insertTestMembership(db, {
      workspaceId,
      userId: targetUser.id,
      roleId: workspaceViewerRole.id,
    });
    const otherMembership = await insertTestMembership(db, {
      workspaceId,
      userId: (await registerGraphQLUser(testApp.app)).id,
      roleId: workspaceViewerRole.id,
    });
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Filtered Event",
    });

    await db.insert(activityLog).values([
      {
        workspaceId,
        actorType: "user",
        actorUserId: owner.id,
        type: "workspace.member_removed",
        summary: "Removed from Filtered Event roster",
        targetType: "workspace_member",
        targetId: targetMembership.id,
        eventId: event.id,
        metadata: {},
      },
      {
        workspaceId,
        actorType: "user",
        actorUserId: owner.id,
        type: "workspace.member_role_changed",
        summary: "Changed role",
        targetType: "workspace_member",
        targetId: targetMembership.id,
        metadata: {},
      },
      {
        workspaceId,
        actorType: "user",
        actorUserId: owner.id,
        type: "workspace.member_removed",
        summary: "Other member",
        targetType: "workspace_member",
        targetId: otherMembership.id,
        metadata: {},
      },
    ]);

    const byType = await queryWorkspaceMember(testApp, {
      auth: owner.auth,
      workspaceId,
      memberId: targetMembership.id,
      filter: { types: ["workspace.member_removed"] },
    });
    const byEventAndQuery = await queryWorkspaceMember(testApp, {
      auth: owner.auth,
      workspaceId,
      memberId: targetMembership.id,
      filter: { eventIds: [event.id], query: "filtered event" },
    });

    expectNoGraphQLErrors(byType);
    expectNoGraphQLErrors(byEventAndQuery);
    expect(byType.data?.workspaceMember?.id).toBe(targetMembership.id);
    expect(
      byType.data?.workspaceMember?.activity.edges.map(
        (edge) => edge.node.type,
      ),
    ).toEqual(["workspace.member_removed"]);
    expect(byType.data?.workspaceMember?.activity.totalCount).toBe(1);
    expect(
      byEventAndQuery.data?.workspaceMember?.activity.edges.map(
        (edge) => edge.node.summary,
      ),
    ).toEqual(["Removed from Filtered Event roster"]);
  });

  it("returns null for workspaceMember when the membership belongs to another workspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const otherWorkspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Other Member Workspace",
    );
    const role = await getSystemRole(testApp.getDb(), "workspace", "viewer");
    const otherMembership = await insertTestMembership(testApp.getDb(), {
      workspaceId: otherWorkspaceId,
      userId: (await registerGraphQLUser(testApp.app)).id,
      roleId: role.id,
    });

    const body = await queryWorkspaceMember(testApp, {
      auth: owner.auth,
      workspaceId,
      memberId: otherMembership.id,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.workspaceMember).toBeNull();
  });

  it("filters member activity out when the viewer lacks per-record activity permission", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const targetUser = await registerGraphQLUser(testApp.app);
    const targetEmail = await loadUserEmail(testApp, targetUser.id);
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const targetMembership = await insertTestMembership(db, {
      workspaceId,
      userId: targetUser.id,
      roleId: workspaceViewerRole.id,
    });

    const restrictedViewer = await registerGraphQLUser(testApp.app);
    const [membersOnlyRole] = await db
      .insert(roles)
      .values({
        workspaceId,
        scope: "workspace",
        name: "Members View Only",
        permissions: ["workspace.members.view"],
        isSystem: false,
      })
      .returning({ id: roles.id });
    if (!membersOnlyRole) {
      throw new Error("Members View Only role was not inserted");
    }
    await insertTestMembership(db, {
      workspaceId,
      userId: restrictedViewer.id,
      roleId: membersOnlyRole.id,
    });

    await db.insert(activityLog).values({
      workspaceId,
      actorType: "user",
      actorUserId: owner.id,
      type: "workspace.member_invited",
      summary: "",
      targetType: "workspace_invitation",
      targetId: randomUUID(),
      metadata: { email: targetEmail },
    });

    const body = await postGraphQL<MemberReadFieldsResponse>({
      app: testApp.app,
      query: MEMBER_READ_FIELDS,
      variables: { workspaceId },
      headers: restrictedViewer.auth,
    });

    expectNoGraphQLErrors(body);
    const targetRow = body.data?.workspaceMembers.find(
      (member) => member.id === targetMembership.id,
    );
    expect(targetRow?.activity.totalCount).toBe(0);
    expect(targetRow?.activity.edges).toEqual([]);
  });

  it("denies the new fields when workspace.members.view is missing", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const db = testApp.getDb();

    const viewer = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    await insertTestMembership(db, {
      workspaceId,
      userId: viewer.id,
      roleId: viewerRole.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: MEMBER_READ_FIELDS,
      variables: { workspaceId },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });
});

type MemberReadFieldsResponse = {
  workspaceMembers: Array<{
    id: string;
    user: { id: string; email: string };
    eventAccessSummary: {
      allEvents: boolean;
      specificEventCount: number;
    };
    eventMemberships: Array<{
      id: string;
      event: { id: string };
      role: { id: string };
    }>;
    activity: {
      totalCount: number;
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      edges: Array<{
        cursor: string;
        node: {
          id: string;
          type: string;
          eventId: string | null;
          targetType: string;
          targetId: string;
          metadata: Record<string, unknown>;
          actorUser: { id: string; email: string } | null;
        };
      }>;
    };
  }>;
};

type WorkspaceMemberResponse = {
  workspaceMember: {
    id: string;
    user: { id: string; email: string };
    activity: {
      totalCount: number;
      edges: Array<{
        node: {
          id: string;
          type: string;
          eventId: string | null;
          summary: string;
          actorLabel: string | null;
          event: { id: string; name: string } | null;
        };
      }>;
    };
  } | null;
};

const queryWorkspaceMember = (
  testApp: TestApp,
  args: {
    auth: { cookie: string };
    workspaceId: string;
    memberId: string;
    filter?: Record<string, unknown>;
  },
) =>
  postGraphQL<WorkspaceMemberResponse>({
    app: testApp.app,
    query: WORKSPACE_MEMBER_QUERY,
    variables: {
      workspaceId: args.workspaceId,
      memberId: args.memberId,
      filter: args.filter ?? null,
    },
    headers: args.auth,
  });

const loadUserEmail = async (
  testApp: TestApp,
  userId: string,
): Promise<string> => {
  const rows = await testApp
    .getDb()
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, userId));
  const email = rows[0]?.email;
  if (!email) throw new Error("loadUserEmail: user not found");
  return email;
};
