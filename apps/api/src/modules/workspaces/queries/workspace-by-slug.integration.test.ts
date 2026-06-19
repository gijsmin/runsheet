import { roles } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { insertTestMembership } from "@test/helpers/workspaces";
import { beforeEach, expect, it } from "vitest";

const WORKSPACE_BY_SLUG = /* GraphQL */ `
  query WS($slug: String!) {
    workspaceBySlug(slug: $slug) {
      id
      slug
      permissions
      role { key scope }
    }
  }
`;

const WORKSPACE_BY_ID = /* GraphQL */ `
  query WByID($id: ID!) { workspace(id: $id) { id slug } }
`;

describeWithTestApp("workspaceBySlug", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("returns the workspace for an active member, with role and permissions populated", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(testApp.app, me.auth, "Acme");
    const idLookup = await postGraphQL<{
      workspace: { slug: string } | null;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_ID,
      variables: { id: wsId },
      headers: me.auth,
    });
    const slug = idLookup.data?.workspace?.slug ?? "";

    const body = await postGraphQL<{
      workspaceBySlug: {
        id: string;
        slug: string;
        permissions: string[];
        role: { key: string; scope: string } | null;
      } | null;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_SLUG,
      variables: { slug },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.workspaceBySlug?.id).toBe(wsId);
    expect(body.data?.workspaceBySlug?.role?.key).toBe("owner");
    expect(body.data?.workspaceBySlug?.role?.scope).toBe("WORKSPACE");
    expect(body.data?.workspaceBySlug?.permissions).toContain("workspace.view");
  });

  it("returns null and produces no error for an unknown slug", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<{
      workspaceBySlug: unknown;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_SLUG,
      variables: { slug: "definitely-does-not-exist" },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.workspaceBySlug).toBeNull();
  });

  it("returns null (no FORBIDDEN) when the slug exists but the viewer has no active membership", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Private",
    );
    const slugRes = await postGraphQL<{
      workspace: { slug: string } | null;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_ID,
      variables: { id: wsId },
      headers: owner.auth,
    });
    const slug = slugRes.data?.workspace?.slug ?? "";

    const stranger = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<{
      workspaceBySlug: unknown;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_SLUG,
      variables: { slug },
      headers: stranger.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.workspaceBySlug).toBeNull();
  });

  it("returns null when an active member lacks workspace.view", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Restricted",
    );
    const slugRes = await postGraphQL<{
      workspace: { slug: string } | null;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_ID,
      variables: { id: wsId },
      headers: owner.auth,
    });
    const slug = slugRes.data?.workspace?.slug ?? "";

    const db = testApp.getDb();
    const noViewRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "No View",
        permissions: ["workspace.members.view"],
      })
      .returning();
    const member = await registerGraphQLUser(testApp.app);
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: noViewRole[0]?.id ?? "",
    });

    const body = await postGraphQL<{
      workspaceBySlug: unknown;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_SLUG,
      variables: { slug },
      headers: member.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.workspaceBySlug).toBeNull();
  });
});
