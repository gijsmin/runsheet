import { randomUUID } from "node:crypto";
import type { Role } from "@runsheet/database";
import { activityLog, roles } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { insertTestEventMembership } from "@test/helpers/events";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { eq, sql } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const WORKSPACE_ACTIVITY_QUERY = /* GraphQL */ `
  query WorkspaceActivity(
    $workspaceId: ID!
    $filter: WorkspaceActivityFilterInput
    $first: Int
    $after: String
  ) {
    workspaceActivity(
      workspaceId: $workspaceId
      filter: $filter
      first: $first
      after: $after
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        cursor
        node {
          id
          type
          eventId
          actorUserId
          targetType
          targetId
          summary
          createdAt
          event {
            id
            name
          }
        }
      }
    }
  }
`;

describeWithTestApp("workspaceActivity query", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("excludes event rows by default and includes authorized event rows when requested", async () => {
    const fixture = await createActivityFixture(testApp);

    const defaultBody = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
    });
    const withEvents = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: { includeEventScoped: true },
    });

    expectNoGraphQLErrors(defaultBody);
    expect(activityTypes(defaultBody)).toEqual(["workspace.updated"]);
    expect(defaultBody.data?.workspaceActivity.totalCount).toBe(1);

    expectNoGraphQLErrors(withEvents);
    expect(activityTypes(withEvents)).toEqual([
      "event.updated",
      "event.created",
      "workspace.updated",
    ]);
    expect(withEvents.data?.workspaceActivity.edges[0]?.node.event?.name).toBe(
      "Event B",
    );
    expect(withEvents.data?.workspaceActivity.totalCount).toBe(3);
  });

  it("returns event rows only for requested events granted through event memberships", async () => {
    const fixture = await createActivityFixture(testApp);
    const db = testApp.getDb();
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const activityOnlyRole = await insertWorkspaceRole(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Activity plus selected events",
      permissions: ["activity.view"],
    });
    const viewer = await registerGraphQLUser(testApp.app);
    const viewerMembership = await insertTestMembership(db, {
      workspaceId: fixture.workspaceId,
      userId: viewer.id,
      roleId: activityOnlyRole.id,
    });
    await insertTestEventMembership(db, {
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventA.id,
      workspaceMembershipId: viewerMembership.id,
      roleId: eventViewerRole.id,
      createdBy: fixture.owner.id,
    });

    const body = await queryWorkspaceActivity(testApp, {
      auth: viewer.auth,
      workspaceId: fixture.workspaceId,
      filter: { includeEventScoped: true },
    });

    expectNoGraphQLErrors(body);
    expect(activityTypes(body)).toEqual(["event.created", "workspace.updated"]);
    expect(
      body.data?.workspaceActivity.edges.map((edge) => edge.node.eventId),
    ).toEqual([fixture.eventA.id, null]);
  });

  it("returns workspace rows only when the caller lacks event activity permissions", async () => {
    const fixture = await createActivityFixture(testApp);
    const activityOnlyRole = await insertWorkspaceRole(testApp, {
      workspaceId: fixture.workspaceId,
      name: "Workspace activity only",
      permissions: ["activity.view"],
    });
    const viewer = await registerGraphQLUser(testApp.app);
    await insertTestMembership(testApp.getDb(), {
      workspaceId: fixture.workspaceId,
      userId: viewer.id,
      roleId: activityOnlyRole.id,
    });

    const body = await queryWorkspaceActivity(testApp, {
      auth: viewer.auth,
      workspaceId: fixture.workspaceId,
    });

    expectNoGraphQLErrors(body);
    expect(activityTypes(body)).toEqual(["workspace.updated"]);
  });

  it("applies actor, type, and time range filters", async () => {
    const fixture = await createActivityFixture(testApp);

    const byActor = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      // The actor's only row is event-scoped (event.created); event rows are
      // excluded unless explicitly requested.
      filter: { actorUserIds: [fixture.actor.id], includeEventScoped: true },
    });
    const byType = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: { types: ["workspace.updated"] },
    });
    const byWindow = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: {
        since: "2026-05-14T00:00:00.000Z",
        until: "2026-05-15T00:00:00.000Z",
        // The row inside this window (event.created) is event-scoped.
        includeEventScoped: true,
      },
    });
    const unknownType = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: { types: ["unknown.type"] },
    });

    expectNoGraphQLErrors(byActor);
    expectNoGraphQLErrors(byType);
    expectNoGraphQLErrors(byWindow);
    expectNoGraphQLErrors(unknownType);
    expect(activityTypes(byActor)).toEqual(["event.created"]);
    expect(activityTypes(byType)).toEqual(["workspace.updated"]);
    expect(activityTypes(byWindow)).toEqual(["event.created"]);
    expect(unknownType.data?.workspaceActivity.edges).toEqual([]);
  });

  it("rejects invalid ranges, page sizes, and malformed cursors", async () => {
    const fixture = await createActivityFixture(testApp);

    const invalidRange = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: {
        since: "2026-05-15T00:00:00.000Z",
        until: "2026-05-15T00:00:00.000Z",
      },
    });
    const tooSmall = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      first: 0,
    });
    const tooLarge = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      first: 101,
    });
    const badCursor = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      after: "not-a-valid-cursor",
    });

    expectGraphQLErrorCode(invalidRange, "INVALID_INPUT");
    expectGraphQLErrorCode(tooSmall, "INVALID_INPUT");
    expectGraphQLErrorCode(tooLarge, "INVALID_INPUT");
    expectGraphQLErrorCode(badCursor, "INVALID_INPUT");
  });

  it("paginates by created_at DESC and id DESC without duplicates", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    await clearWorkspaceActivity(testApp, workspaceId);
    const createdAt = new Date("2026-05-15T12:00:00.000Z");
    await testApp
      .getDb()
      .insert(activityLog)
      .values([
        activityRow({
          id: "1d5db22b-3f37-4f3c-89d2-7c5e96f1a111",
          workspaceId,
          actorUserId: owner.id,
          type: "workspace.first",
          createdAt,
        }),
        activityRow({
          id: "1d5db22b-3f37-4f3c-89d2-7c5e96f1a333",
          workspaceId,
          actorUserId: owner.id,
          type: "workspace.third",
          createdAt,
        }),
        activityRow({
          id: "1d5db22b-3f37-4f3c-89d2-7c5e96f1a222",
          workspaceId,
          actorUserId: owner.id,
          type: "workspace.second",
          createdAt,
        }),
      ]);

    const firstPage = await queryWorkspaceActivity(testApp, {
      auth: owner.auth,
      workspaceId,
      first: 2,
    });
    expectNoGraphQLErrors(firstPage);
    const endCursor = firstPage.data?.workspaceActivity.pageInfo.endCursor;
    expect(endCursor).toEqual(expect.any(String));
    if (typeof endCursor !== "string") {
      throw new Error("expected workspace activity end cursor");
    }

    const secondPage = await queryWorkspaceActivity(testApp, {
      auth: owner.auth,
      workspaceId,
      first: 2,
      after: endCursor,
    });
    expectNoGraphQLErrors(secondPage);

    expect(activityTypes(firstPage)).toEqual([
      "workspace.third",
      "workspace.second",
    ]);
    expect(activityTypes(secondPage)).toEqual(["workspace.first"]);
    expect([
      ...activityIds(firstPage),
      ...activityIds(secondPage),
    ]).toHaveLength(3);
  });

  it("denies callers without activity.view and preserves workspace isolation", async () => {
    const fixture = await createActivityFixture(testApp);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const unauthorized = await registerGraphQLUser(testApp.app);
    await insertTestMembership(db, {
      workspaceId: fixture.workspaceId,
      userId: unauthorized.id,
      roleId: viewerRole.id,
    });

    const otherOwner = await registerGraphQLUser(testApp.app);
    const otherWorkspaceId = await createGraphQLWorkspace(
      testApp.app,
      otherOwner.auth,
      "Other Workspace",
    );
    await clearWorkspaceActivity(testApp, otherWorkspaceId);

    const missingPermission = await queryWorkspaceActivity(testApp, {
      auth: unauthorized.auth,
      workspaceId: fixture.workspaceId,
    });
    const crossWorkspace = await queryWorkspaceActivity(testApp, {
      auth: otherOwner.auth,
      workspaceId: fixture.workspaceId,
    });

    // A member who lacks activity.view can see the workspace exists -> FORBIDDEN.
    expectGraphQLErrorCode(missingPermission, "FORBIDDEN");
    // A non-member must not learn the workspace exists -> NOT_FOUND (anti-enumeration).
    expectGraphQLErrorCode(crossWorkspace, "NOT_FOUND");
  });

  // --- WP-07: lossless cursor, first-page-only totalCount, auth-before-parse,
  // actorUserIds validation. ---

  it("paginates losslessly across rows sharing a millisecond (microsecond keyset)", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    await clearWorkspaceActivity(testApp, workspaceId);
    // Three rows in the SAME millisecond but different microseconds. Inserted via
    // raw SQL so the µs survive (a JS Date would truncate to ms). The old cursor
    // encoded ms only and silently dropped the larger-µs rows from later pages.
    const ids = [
      "2a000000-0000-4000-8000-000000000001",
      "2a000000-0000-4000-8000-000000000002",
      "2a000000-0000-4000-8000-000000000003",
    ];
    await testApp.getDb().execute(sql`
      INSERT INTO activity_log
        (id, workspace_id, event_id, actor_type, actor_user_id, actor_label,
         type, summary, target_type, target_id, metadata, created_at)
      VALUES
        (${ids[0]}, ${workspaceId}, NULL, 'user', ${owner.id}, 'Test Actor',
         'workspace.micro_a', 'workspace.micro_a', 'workspace', ${workspaceId},
         '{}'::jsonb, '2026-05-15 12:00:00.000111+00'),
        (${ids[1]}, ${workspaceId}, NULL, 'user', ${owner.id}, 'Test Actor',
         'workspace.micro_b', 'workspace.micro_b', 'workspace', ${workspaceId},
         '{}'::jsonb, '2026-05-15 12:00:00.000222+00'),
        (${ids[2]}, ${workspaceId}, NULL, 'user', ${owner.id}, 'Test Actor',
         'workspace.micro_c', 'workspace.micro_c', 'workspace', ${workspaceId},
         '{}'::jsonb, '2026-05-15 12:00:00.000333+00')
    `);

    const seen: string[] = [];
    let after: string | null = null;
    for (let page = 0; page < 4; page++) {
      const body: { data?: WorkspaceActivityResponse } =
        await queryWorkspaceActivity(testApp, {
          auth: owner.auth,
          workspaceId,
          first: 1,
          after,
        });
      expectNoGraphQLErrors(body);
      const edges = body.data?.workspaceActivity.edges ?? [];
      if (edges.length === 0) break;
      for (const edge of edges) seen.push(edge.node.id);
      after = body.data?.workspaceActivity.pageInfo.endCursor ?? null;
      if (body.data?.workspaceActivity.pageInfo.hasNextPage !== true) break;
    }

    // All three rows surface exactly once — none dropped despite the shared ms.
    expect([...seen].sort()).toEqual([...ids].sort());
  });

  it("computes totalCount on the first page only and skips it on cursor pages", async () => {
    const fixture = await createActivityFixture(testApp);

    const firstPage = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: { includeEventScoped: true },
      first: 1,
    });
    expectNoGraphQLErrors(firstPage);
    expect(firstPage.data?.workspaceActivity.totalCount).toBe(3);
    const endCursor = firstPage.data?.workspaceActivity.pageInfo.endCursor;
    if (typeof endCursor !== "string") {
      throw new Error("expected workspace activity end cursor");
    }

    const secondPage = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: { includeEventScoped: true },
      first: 1,
      after: endCursor,
    });
    expectNoGraphQLErrors(secondPage);
    expect(secondPage.data?.workspaceActivity.totalCount).toBeNull();
  });

  it("rejects a non-UUID actorUserId filter with INVALID_INPUT", async () => {
    const fixture = await createActivityFixture(testApp);
    const body = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: { actorUserIds: ["not-a-uuid"] },
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects more than 50 actorUserIds with INVALID_INPUT", async () => {
    const fixture = await createActivityFixture(testApp);
    const tooMany = Array.from({ length: 51 }, () => randomUUID());
    const body = await queryWorkspaceActivity(testApp, {
      auth: fixture.owner.auth,
      workspaceId: fixture.workspaceId,
      filter: { actorUserIds: tooMany },
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("authorizes before parsing: a non-member sending a bad cursor gets NOT_FOUND", async () => {
    const fixture = await createActivityFixture(testApp);
    const stranger = await registerGraphQLUser(testApp.app);
    const body = await queryWorkspaceActivity(testApp, {
      auth: stranger.auth,
      workspaceId: fixture.workspaceId,
      after: "not-a-valid-cursor",
    });
    // Auth runs first, so a non-member never learns the cursor was malformed.
    expectGraphQLErrorCode(body, "NOT_FOUND");
  });
});

type WorkspaceActivityResponse = {
  workspaceActivity: {
    totalCount: number | null;
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    edges: Array<{
      cursor: string;
      node: {
        id: string;
        type: string;
        eventId: string | null;
        actorUserId: string | null;
        targetType: string;
        targetId: string;
        summary: string;
        createdAt: string;
        event: { id: string; name: string } | null;
      };
    }>;
  };
};

const queryWorkspaceActivity = (
  testApp: TestApp,
  args: {
    auth: { cookie: string };
    workspaceId: string;
    filter?: Record<string, unknown>;
    first?: number;
    after?: string | null;
  },
) =>
  postGraphQL<WorkspaceActivityResponse>({
    app: testApp.app,
    query: WORKSPACE_ACTIVITY_QUERY,
    variables: {
      workspaceId: args.workspaceId,
      filter: args.filter ?? null,
      first: args.first ?? null,
      after: args.after ?? null,
    },
    headers: args.auth,
  });

const activityTypes = (body: { data?: WorkspaceActivityResponse }): string[] =>
  body.data?.workspaceActivity.edges.map((edge) => edge.node.type) ?? [];

const activityIds = (body: { data?: WorkspaceActivityResponse }): string[] =>
  body.data?.workspaceActivity.edges.map((edge) => edge.node.id) ?? [];

const createActivityFixture = async (testApp: TestApp) => {
  const owner = await registerGraphQLUser(testApp.app);
  const actor = await registerGraphQLUser(testApp.app);
  const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
  await clearWorkspaceActivity(testApp, workspaceId);

  const eventA = await testApp.repos.events.create({
    workspaceId,
    name: "Event A",
    slug: "event-a",
    timezone: "Europe/Amsterdam",
  });
  const eventB = await testApp.repos.events.create({
    workspaceId,
    name: "Event B",
    slug: "event-b",
    timezone: "Europe/Amsterdam",
  });

  await testApp
    .getDb()
    .insert(activityLog)
    .values([
      activityRow({
        workspaceId,
        actorUserId: owner.id,
        type: "workspace.updated",
        createdAt: new Date("2026-05-13T10:00:00.000Z"),
      }),
      activityRow({
        workspaceId,
        eventId: eventA.id,
        actorUserId: actor.id,
        type: "event.created",
        createdAt: new Date("2026-05-14T10:00:00.000Z"),
      }),
      activityRow({
        workspaceId,
        eventId: eventB.id,
        actorUserId: owner.id,
        type: "event.updated",
        createdAt: new Date("2026-05-15T10:00:00.000Z"),
      }),
    ]);

  return { actor, eventA, eventB, owner, workspaceId };
};

const activityRow = (args: {
  id?: string;
  workspaceId: string;
  eventId?: string | null;
  actorUserId: string;
  type: string;
  createdAt: Date;
}) => ({
  id: args.id ?? randomUUID(),
  workspaceId: args.workspaceId,
  eventId: args.eventId ?? null,
  actorType: "user",
  actorUserId: args.actorUserId,
  actorLabel: "Test Actor",
  type: args.type,
  summary: args.type,
  targetType: "workspace",
  targetId: args.workspaceId,
  metadata: {},
  createdAt: args.createdAt,
});

const clearWorkspaceActivity = async (
  testApp: TestApp,
  workspaceId: string,
) => {
  await testApp
    .getDb()
    .delete(activityLog)
    .where(eq(activityLog.workspaceId, workspaceId));
};

const insertWorkspaceRole = async (
  testApp: TestApp,
  args: {
    workspaceId: string;
    name: string;
    permissions: string[];
  },
): Promise<Role> => {
  const [role] = await testApp
    .getDb()
    .insert(roles)
    .values({
      workspaceId: args.workspaceId,
      scope: "workspace",
      name: args.name,
      permissions: args.permissions,
      isSystem: false,
    })
    .returning();
  if (!role) throw new Error("insertWorkspaceRole returned no rows");
  return role;
};
