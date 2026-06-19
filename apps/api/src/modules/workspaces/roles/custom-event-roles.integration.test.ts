import { roles } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLEvent,
  grantGraphQLEventMembership,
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

const CREATE_ROLE_MUTATION = /* GraphQL */ `
  mutation CreateRole($workspaceId: ID!, $input: CreateRoleInput!) {
    createRole(workspaceId: $workspaceId, input: $input) {
      id name scope isSystem isDeleted permissions { key }
    }
  }
`;

const DELETE_ROLE_MUTATION = /* GraphQL */ `
  mutation DeleteRole($roleId: ID!) {
    deleteRole(roleId: $roleId) { id isDeleted }
  }
`;

const REVOKE_EVENT_MEMBERSHIP_MUTATION = /* GraphQL */ `
  mutation Revoke($eventMembershipId: ID!) {
    revokeEventMembership(eventMembershipId: $eventMembershipId)
  }
`;

const EVENT_QUERY = /* GraphQL */ `
  query EventQ($id: ID!) {
    event(id: $id) { id }
  }
`;

const UPDATE_EVENT_MUTATION = /* GraphQL */ `
  mutation UpdateEvent($eventId: ID!, $input: UpdateEventInput!) {
    updateEvent(eventId: $eventId, input: $input) { id name }
  }
`;

describeWithTestApp("custom event roles", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("custom event role can be created, granted, enforced, and only deleted after revocation", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventX = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "X",
    });
    const eventY = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Y",
    });

    const createBody = await postGraphQL<{
      createRole: {
        id: string;
        scope: string;
        isSystem: boolean;
        permissions: Array<{ key: string }>;
      };
    }>({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "EVENT",
          name: "Event Captain",
          permissionKeys: [
            "event.view",
            "event.update",
            "event.settings.manage",
          ],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(createBody);
    expect(createBody.data?.createRole.scope).toBe("EVENT");
    expect(createBody.data?.createRole.isSystem).toBe(false);
    const customRoleId = createBody.data?.createRole.id ?? "";
    const permissionKeys =
      createBody.data?.createRole.permissions.map((p) => p.key) ?? [];
    expect(permissionKeys.sort()).toEqual([
      "event.settings.manage",
      "event.update",
      "event.view",
    ]);

    const db = testApp.getDb();
    const member = await registerGraphQLUser(testApp.app);
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const memberMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: viewerWorkspaceRole.id,
    });

    const granted = await grantGraphQLEventMembership(testApp.app, owner.auth, {
      eventId: eventX.id,
      workspaceMembershipId: memberMembership.id,
      roleId: customRoleId,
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

    const updateY = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT_MUTATION,
      variables: { eventId: eventY.id, input: { name: "Y-renamed" } },
      headers: member.auth,
    });
    expect(updateY.errors).toBeDefined();

    const deleteWhileAssigned = await postGraphQL({
      app: testApp.app,
      query: DELETE_ROLE_MUTATION,
      variables: { roleId: customRoleId },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(deleteWhileAssigned, "CONFLICT");

    const revoke = await postGraphQL({
      app: testApp.app,
      query: REVOKE_EVENT_MEMBERSHIP_MUTATION,
      variables: { eventMembershipId: granted.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(revoke);

    const deleteAfterRevoke = await postGraphQL<{
      deleteRole: { id: string; isDeleted: boolean };
    }>({
      app: testApp.app,
      query: DELETE_ROLE_MUTATION,
      variables: { roleId: customRoleId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(deleteAfterRevoke);
    expect(deleteAfterRevoke.data?.deleteRole.isDeleted).toBe(true);

    const rolesRows = await db
      .select()
      .from(roles)
      .where(eq(roles.id, customRoleId));
    expect(rolesRows).toHaveLength(1);
    expect(rolesRows[0]?.deletedAt).not.toBeNull();
  });

  it("event role validation rejects workspace-only permission keys", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);

    const workspaceKey = await postGraphQL({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "EVENT",
          name: "Bad WS Permission",
          permissionKeys: ["workspace.members.invite"],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(workspaceKey, "INVALID_INPUT");

    const eventCreateKey = await postGraphQL({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "EVENT",
          name: "Bad Event Create",
          permissionKeys: ["event.create"],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(eventCreateKey, "INVALID_INPUT");
  });

  it("case-insensitive name uniqueness applies per workspace and scope", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsAId = await createProGraphQLWorkspace(testApp, owner.auth, "WS A");
    const wsBId = await createProGraphQLWorkspace(testApp, owner.auth, "WS B");

    const firstCreate = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsAId,
        input: {
          scope: "EVENT",
          name: "Event Captain",
          permissionKeys: ["event.view"],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(firstCreate);

    const sameNameSameScope = await postGraphQL({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsAId,
        input: {
          scope: "EVENT",
          name: "event captain",
          permissionKeys: ["event.view"],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(sameNameSameScope, "CONFLICT");

    const sameNameDifferentScope = await postGraphQL<{
      createRole: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsAId,
        input: {
          scope: "WORKSPACE",
          name: "Event Captain",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(sameNameDifferentScope);

    const sameNameDifferentWorkspace = await postGraphQL<{
      createRole: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_ROLE_MUTATION,
      variables: {
        workspaceId: wsBId,
        input: {
          scope: "EVENT",
          name: "Event Captain",
          permissionKeys: ["event.view"],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(sameNameDifferentWorkspace);
  });
});
