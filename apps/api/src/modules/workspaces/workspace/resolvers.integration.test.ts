import {
  activityLog,
  workspaceBilling,
  workspaceMemberships,
  workspaces,
} from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, desc, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

const CREATE_WORKSPACE = /* GraphQL */ `
  mutation CW($input: CreateWorkspaceInput!) {
    createWorkspace(input: $input) { id name slug }
  }
`;

const UPDATE_WORKSPACE = /* GraphQL */ `
  mutation UW($workspaceId: ID!, $input: UpdateWorkspaceInput!) {
    updateWorkspace(workspaceId: $workspaceId, input: $input) {
      id name slug defaultTimezone defaultLocale startOfWeek
    }
  }
`;

const WORKSPACE_QUERY = /* GraphQL */ `
  query WS($id: ID, $slug: String) {
    workspace(id: $id, slug: $slug) { id name slug }
  }
`;

const MY_WORKSPACES = /* GraphQL */ `
  query MW {
    myWorkspaces { id status workspace { id slug } }
  }
`;

describeWithTestApp("workspace resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("createWorkspace creates workspace + Owner membership + activity row", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<{
      createWorkspace: { id: string; name: string; slug: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Acme" } },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    const ws = body.data?.createWorkspace;
    expect(ws?.name).toBe("Acme");
    expect(ws?.slug).toBe("acme");

    const db = testApp.getDb();
    const wsRows = await db.select().from(workspaces);
    expect(wsRows).toHaveLength(1);

    const billingRows = await db
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.workspaceId, ws?.id ?? ""));
    expect(billingRows).toHaveLength(1);
    expect(billingRows[0]?.planKey).toBe("free");
    expect(billingRows[0]?.subscriptionStatus).toBe("free");

    const memberships = await db
      .select()
      .from(workspaceMemberships)
      .where(eq(workspaceMemberships.workspaceId, ws?.id ?? ""));
    expect(memberships).toHaveLength(1);
    expect(memberships[0]?.userId).toBe(me.id);
    expect(memberships[0]?.status).toBe("active");

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, ws?.id ?? ""),
          eq(activityLog.type, "workspace.created"),
        ),
      );
    expect(activities).toHaveLength(1);
  });

  it("createWorkspace generates -2 suffix on slug collision", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const first = await postGraphQL<{
      createWorkspace: { slug: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Acme" } },
      headers: me.auth,
    });
    const second = await postGraphQL<{
      createWorkspace: { slug: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Acme" } },
      headers: me.auth,
    });
    expect(first.data?.createWorkspace.slug).toBe("acme");
    expect(second.data?.createWorkspace.slug).toBe("acme-2");
  });

  it("createWorkspace rejects supplied slug collision with SLUG_TAKEN", async () => {
    const me = await registerGraphQLUser(testApp.app);
    await postGraphQL({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "First", slug: "abcd" } },
      headers: me.auth,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Second", slug: "abcd" } },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "SLUG_TAKEN");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("updateWorkspace rejects malformed slug", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Acme" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: { workspaceId: wsId, input: { slug: "Bad Slug!" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("updateWorkspace rejects reserved slugs", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Acme" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: { workspaceId: wsId, input: { slug: "api" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "SLUG_RESERVED");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("updateWorkspace with only name preserves slug (partial-update regression)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string; slug: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Old" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";
    const originalSlug = created.data?.createWorkspace.slug;

    const body = await postGraphQL<{
      updateWorkspace: { name: string; slug: string };
    }>({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: { workspaceId: wsId, input: { name: "New" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateWorkspace.name).toBe("New");
    expect(body.data?.updateWorkspace.slug).toBe(originalSlug);
  });

  it("updateWorkspace writes canonical workspace.updated activity metadata", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string; name: string; slug: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Old Name" } },
      headers: me.auth,
    });
    const ws = created.data?.createWorkspace;
    const wsId = ws?.id ?? "";

    const body = await postGraphQL<{
      updateWorkspace: {
        name: string;
        slug: string;
        defaultTimezone: string | null;
        defaultLocale: string | null;
        startOfWeek: string | null;
      };
    }>({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: {
          name: "New Name",
          slug: "new-name",
          defaultTimezone: "Europe/Amsterdam",
          startOfWeek: "MONDAY",
        },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    const activities = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.updated"),
        ),
      );

    expect(activities).toHaveLength(1);
    expect(activities[0]?.targetType).toBe("workspace");
    expect(activities[0]?.targetId).toBe(wsId);
    expect(activities[0]?.summary).toBe("New Name");
    expect(activities[0]?.metadata).toEqual({
      name: { from: "Old Name", to: "New Name" },
      slug: { from: ws?.slug, to: "new-name" },
      default_timezone: { from: null, to: "Europe/Amsterdam" },
      start_of_week: { from: null, to: "monday" },
    });
  });

  it("updateWorkspace persists and returns workspace default preferences", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Prefs" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    const body = await postGraphQL<{
      updateWorkspace: {
        defaultTimezone: string | null;
        defaultLocale: string | null;
        startOfWeek: string | null;
      };
    }>({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: {
          defaultTimezone: "Europe/Amsterdam",
          defaultLocale: "nl-NL",
          startOfWeek: "SUNDAY",
        },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.updateWorkspace).toMatchObject({
      defaultTimezone: "Europe/Amsterdam",
      defaultLocale: "nl-NL",
      startOfWeek: "SUNDAY",
    });

    const row = await testApp.repos.workspaces.findById(wsId);
    expect(row).toMatchObject({
      defaultTimezone: "Europe/Amsterdam",
      defaultLocale: "nl-NL",
      startOfWeek: "sunday",
    });
  });

  it("updateWorkspace accepts each startOfWeek value", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Week" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    for (const value of ["SUNDAY", "MONDAY"] as const) {
      const body = await postGraphQL<{
        updateWorkspace: { startOfWeek: string | null };
      }>({
        app: testApp.app,
        query: UPDATE_WORKSPACE,
        variables: { workspaceId: wsId, input: { startOfWeek: value } },
        headers: me.auth,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.updateWorkspace.startOfWeek).toBe(value);
      const row = await testApp.repos.workspaces.findById(wsId);
      expect(row?.startOfWeek).toBe(value.toLowerCase());
    }
  });

  it("updateWorkspace rejects invalid default preference values without partial update", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string; name: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Invalid Prefs" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    const badTimezone = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: {
          name: "Should Not Persist",
          defaultTimezone: "Mars/Olympus_Mons",
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(badTimezone, "INVALID_TIMEZONE");
    expect(badTimezone.errors?.[0]?.extensions?.path).toEqual([
      "defaultTimezone",
    ]);

    const badLocale = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: { name: "Still Nope", defaultLocale: "xx-ZZ" },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(badLocale, "INVALID_INPUT");
    expect(badLocale.errors?.[0]?.extensions?.path).toEqual(["defaultLocale"]);

    const badStartOfWeek = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: { name: "Enum Nope", startOfWeek: "FRIDAY" },
      },
      headers: me.auth,
    });
    expect(badStartOfWeek.errors?.[0]).toBeDefined();

    const row = await testApp.repos.workspaces.findById(wsId);
    expect(row).toMatchObject({
      name: created.data?.createWorkspace.name,
      defaultTimezone: null,
      defaultLocale: null,
      startOfWeek: null,
    });
    expect(await listWorkspaceUpdatedActivities(testApp, wsId)).toHaveLength(0);
  });

  it("updateWorkspace clears preferences to null and records snake_case metadata", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Clear Prefs" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";
    await testApp
      .getDb()
      .update(workspaces)
      .set({
        defaultTimezone: "Europe/Amsterdam",
        defaultLocale: "nl-NL",
        startOfWeek: "monday",
      })
      .where(eq(workspaces.id, wsId));

    const body = await postGraphQL<{
      updateWorkspace: {
        defaultTimezone: string | null;
        defaultLocale: string | null;
        startOfWeek: string | null;
      };
    }>({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: {
          defaultTimezone: null,
          defaultLocale: null,
          startOfWeek: null,
        },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.updateWorkspace).toMatchObject({
      defaultTimezone: null,
      defaultLocale: null,
      startOfWeek: null,
    });

    const row = await testApp.repos.workspaces.findById(wsId);
    expect(row).toMatchObject({
      defaultTimezone: null,
      defaultLocale: null,
      startOfWeek: null,
    });
    const activities = await listWorkspaceUpdatedActivities(testApp, wsId);
    expect(activities).toHaveLength(1);
    expect(activities[0]?.metadata).toEqual({
      default_timezone: { from: "Europe/Amsterdam", to: null },
      default_locale: { from: "nl-NL", to: null },
      start_of_week: { from: "monday", to: null },
    });
  });

  it("updateWorkspace no-op preference repeat writes no activity row", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "No Op" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";
    await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: { defaultTimezone: "Europe/Amsterdam" },
      },
      headers: me.auth,
    });

    const body = await postGraphQL<{
      updateWorkspace: { defaultTimezone: string | null };
    }>({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: { defaultTimezone: "Europe/Amsterdam" },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.updateWorkspace.defaultTimezone).toBe("Europe/Amsterdam");
    expect(await listWorkspaceUpdatedActivities(testApp, wsId)).toHaveLength(1);
  });

  it("updateWorkspace accepts a partial patch against existing null preference columns", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Existing Nulls" } },
      headers: me.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    const body = await postGraphQL<{
      updateWorkspace: {
        defaultTimezone: string | null;
        defaultLocale: string | null;
        startOfWeek: string | null;
      };
    }>({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: { defaultTimezone: "Europe/Amsterdam" },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.updateWorkspace).toMatchObject({
      defaultTimezone: "Europe/Amsterdam",
      defaultLocale: null,
      startOfWeek: null,
    });
  });

  it("updateWorkspace rejects unauthenticated and unauthorized preference edits", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Permissions" } },
      headers: owner.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    const unauthenticated = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: { defaultTimezone: "Europe/Amsterdam" },
      },
    });
    expectGraphQLErrorCode(unauthenticated, "UNAUTHENTICATED");

    const viewer = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );
    await insertTestMembership(testApp.getDb(), {
      workspaceId: wsId,
      userId: viewer.id,
      roleId: viewerRole.id,
    });

    const forbidden = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: wsId,
        input: { defaultTimezone: "Europe/Amsterdam" },
      },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(forbidden, "FORBIDDEN");
  });

  it("updateWorkspace rejects preference edits outside the caller workspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    await postGraphQL({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Own Workspace" } },
      headers: owner.auth,
    });
    const other = await registerGraphQLUser(testApp.app);
    const otherWorkspace = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Other Workspace" } },
      headers: other.auth,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: otherWorkspace.data?.createWorkspace.id ?? "",
        input: { defaultTimezone: "Europe/Amsterdam" },
      },
      headers: owner.auth,
    });

    expectGraphQLErrorCode(body, "NOT_FOUND");
  });

  it("updateWorkspace rejects slug collision with SLUG_TAKEN", async () => {
    const me = await registerGraphQLUser(testApp.app);
    await postGraphQL({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "First" } },
      headers: me.auth,
    });
    const second = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Second" } },
      headers: me.auth,
    });
    const secondId = second.data?.createWorkspace.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: { workspaceId: secondId, input: { slug: "first" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "SLUG_TAKEN");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["slug"]);
  });

  it("workspace(id) for non-member returns null without an existence leak", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const created = await postGraphQL<{
      createWorkspace: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Private" } },
      headers: owner.auth,
    });
    const wsId = created.data?.createWorkspace.id ?? "";

    const outsider = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<{ workspace: null }>({
      app: testApp.app,
      query: WORKSPACE_QUERY,
      variables: { id: wsId },
      headers: outsider.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.workspace).toBeNull();
  });

  it("myWorkspaces returns only active memberships", async () => {
    const me = await registerGraphQLUser(testApp.app);
    await postGraphQL({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Active" } },
      headers: me.auth,
    });

    // Mark the membership as removed directly in the DB.
    const db = testApp.getDb();
    const ms = await db.select().from(workspaceMemberships);
    await db
      .update(workspaceMemberships)
      .set({ status: "removed", removedAt: new Date() })
      .where(eq(workspaceMemberships.id, ms[0]?.id ?? ""));

    // Now create a new active workspace.
    await postGraphQL({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: { input: { name: "Live" } },
      headers: me.auth,
    });

    const body = await postGraphQL<{
      myWorkspaces: Array<{
        status: string;
        workspace: { slug: string };
      }>;
    }>({
      app: testApp.app,
      query: MY_WORKSPACES,
      variables: {},
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.myWorkspaces).toHaveLength(1);
    expect(body.data?.myWorkspaces[0]?.workspace.slug).toBe("live");
  });
});

const listWorkspaceUpdatedActivities = (
  testApp: TestApp,
  workspaceId: string,
) =>
  testApp
    .getDb()
    .select()
    .from(activityLog)
    .where(
      and(
        eq(activityLog.workspaceId, workspaceId),
        eq(activityLog.type, "workspace.updated"),
      ),
    )
    .orderBy(desc(activityLog.createdAt));
