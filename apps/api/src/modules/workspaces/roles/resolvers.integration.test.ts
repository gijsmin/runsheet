import { activityLog, roles, users } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLEvent,
  insertTestEventMembership,
} from "@test/helpers/events";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectGraphQLErrorDetailCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it, vi } from "vitest";

const ROLES_QUERY = /* GraphQL */ `
  query RR($workspaceId: ID!, $scope: RoleScope, $includeDeleted: Boolean) {
    roles(workspaceId: $workspaceId, scope: $scope, includeDeleted: $includeDeleted) {
      id name scope isSystem isDeleted description
    }
  }
`;

const ROLE_QUERY = /* GraphQL */ `
  query Role($workspaceId: ID!, $roleId: ID!) {
    role(workspaceId: $workspaceId, roleId: $roleId) {
      id name scope isDeleted
    }
  }
`;

const CREATE_ROLE = /* GraphQL */ `
  mutation CR($workspaceId: ID!, $input: CreateRoleInput!) {
    createRole(workspaceId: $workspaceId, input: $input) {
      id name scope description permissions { key }
    }
  }
`;

const UPDATE_ROLE = /* GraphQL */ `
  mutation UR($roleId: ID!, $input: UpdateRoleInput!) {
    updateRole(roleId: $roleId, input: $input) {
      id name description
    }
  }
`;

const DELETE_ROLE = /* GraphQL */ `
  mutation DR($roleId: ID!) {
    deleteRole(roleId: $roleId) { id isDeleted }
  }
`;

const RESTORE_ROLE = /* GraphQL */ `
  mutation RR($roleId: ID!) {
    restoreRole(roleId: $roleId) { id isDeleted }
  }
`;

const UPDATE_PERMISSIONS = /* GraphQL */ `
  mutation URP($roleId: ID!, $permissionKeys: [String!]!) {
    updateRolePermissions(roleId: $roleId, permissionKeys: $permissionKeys) {
      id permissions { key }
    }
  }
`;

const PERMISSION_CATALOG = /* GraphQL */ `
  query PC($workspaceId: ID!) {
    permissionCatalog(workspaceId: $workspaceId) {
      key label description category
    }
  }
`;

const ROLE_ASSIGNMENTS_QUERY = /* GraphQL */ `
  query RoleAssignments($workspaceId: ID!) {
    roles(workspaceId: $workspaceId, includeDeleted: true) {
      id
      name
      scope
      assignedMemberCount
      assignedMembers(first: 10) {
        totalCount
        pageInfo { hasNextPage endCursor }
        edges {
          cursor
          node { id user { email } }
        }
      }
      assignedInvitations(first: 10) {
        totalCount
        edges {
          cursor
          node { id email }
        }
      }
      assignedEventMemberships(first: 10) {
        totalCount
        edges {
          cursor
          node {
            id
            event { id name }
            workspaceMember { id user { email } }
          }
        }
      }
    }
  }
`;

describeWithTestApp("role resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("roles excludes deleted by default and respects includeDeleted", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const created = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "Custom",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: me.auth,
    });
    const roleId = created.data?.createRole.id ?? "";
    await postGraphQL({
      app: testApp.app,
      query: DELETE_ROLE,
      variables: { roleId },
      headers: me.auth,
    });

    const without = await postGraphQL<{
      roles: Array<{ id: string; isSystem: boolean }>;
    }>({
      app: testApp.app,
      query: ROLES_QUERY,
      variables: { workspaceId: wsId },
      headers: me.auth,
    });
    expect(without.data?.roles.find((r) => r.id === roleId)).toBeUndefined();

    const withDeleted = await postGraphQL<{
      roles: Array<{ id: string }>;
    }>({
      app: testApp.app,
      query: ROLES_QUERY,
      variables: { workspaceId: wsId, includeDeleted: true },
      headers: me.auth,
    });
    expect(withDeleted.data?.roles.find((r) => r.id === roleId)).toBeDefined();
  });

  it("createRole rejects duplicate active name (case-insensitive)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    await postGraphQL({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "Manager",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: me.auth,
    });

    const dup = await postGraphQL({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "manager",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(dup, "CONFLICT");
  });

  it("createRole rejects event-scope role with workspace-only permission", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "EVENT",
          name: "Crew",
          permissionKeys: ["workspace.update"],
        },
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("system role mutations are rejected with FORBIDDEN", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    void wsId;

    const db = testApp.getDb();
    const ownerRole = await getSystemRole(db, "workspace", "owner");

    const updateRes = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ROLE,
      variables: { roleId: ownerRole.id, input: { name: "Boss" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(updateRes, "FORBIDDEN");
    expectGraphQLErrorDetailCode(updateRes, "ROLE_IS_SYSTEM");

    const deleteRes = await postGraphQL({
      app: testApp.app,
      query: DELETE_ROLE,
      variables: { roleId: ownerRole.id },
      headers: me.auth,
    });
    expectGraphQLErrorCode(deleteRes, "FORBIDDEN");
    expectGraphQLErrorDetailCode(deleteRes, "ROLE_IS_SYSTEM");

    const permsRes = await postGraphQL({
      app: testApp.app,
      query: UPDATE_PERMISSIONS,
      variables: {
        roleId: ownerRole.id,
        permissionKeys: ["workspace.view"],
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(permsRes, "FORBIDDEN");
    expectGraphQLErrorDetailCode(permsRes, "ROLE_IS_SYSTEM");
  });

  const createCustomRole = async (
    wsId: string,
    auth: { cookie: string; "x-csrf-token": string },
    name: string,
  ): Promise<string> => {
    const created = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: { scope: "WORKSPACE", name, permissionKeys: ["workspace.view"] },
      },
      headers: auth,
    });
    return created.data?.createRole.id ?? "";
  };

  it("updateCustom repo guard refuses to edit a soft-deleted role", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const roleId = await createCustomRole(wsId, me.auth, "Editor");
    await postGraphQL({
      app: testApp.app,
      query: DELETE_ROLE,
      variables: { roleId },
      headers: me.auth,
    });

    // The resolver guards `deletedAt` first; this asserts the repository WHERE
    // (isNull(deletedAt)) is the defense-in-depth backstop for direct callers.
    await expect(
      testApp.repos.roles.updateCustom(roleId, { name: "Renamed" }),
    ).rejects.toThrow();

    const [row] = await testApp
      .getDb()
      .select()
      .from(roles)
      .where(eq(roles.id, roleId));
    expect(row?.name).toBe("Editor");
  });

  it("restoreRole returns CONFLICT when an active same-name role exists", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const deletedId = await createCustomRole(wsId, me.auth, "Squad");
    await postGraphQL({
      app: testApp.app,
      query: DELETE_ROLE,
      variables: { roleId: deletedId },
      headers: me.auth,
    });
    await createCustomRole(wsId, me.auth, "Squad");

    const body = await postGraphQL({
      app: testApp.app,
      query: RESTORE_ROLE,
      variables: { roleId: deletedId },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "CONFLICT");
  });

  it("restoreRole maps a concurrent same-name unique violation to CONFLICT, not 500", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const deletedId = await createCustomRole(wsId, me.auth, "Squad");
    await postGraphQL({
      app: testApp.app,
      query: DELETE_ROLE,
      variables: { roleId: deletedId },
      headers: me.auth,
    });
    await createCustomRole(wsId, me.auth, "Squad");

    // Simulate the race window: the pre-flight name check sees no active row,
    // so clearDeletedAt's UPDATE hits the partial unique index directly.
    const spy = vi
      .spyOn(testApp.repos.roles, "findActiveByNameInWorkspaceAndScope")
      .mockResolvedValue(null);
    try {
      const body = await postGraphQL({
        app: testApp.app,
        query: RESTORE_ROLE,
        variables: { roleId: deletedId },
        headers: me.auth,
      });
      expectGraphQLErrorCode(body, "CONFLICT");
    } finally {
      spy.mockRestore();
    }
  });

  it("updateRole with only name preserves description (undefined-clears-field regression)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const created = await postGraphQL<{
      createRole: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "Editor",
          description: "Edits things",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: me.auth,
    });
    const roleId = created.data?.createRole.id ?? "";

    const body = await postGraphQL<{
      updateRole: { name: string; description: string | null };
    }>({
      app: testApp.app,
      query: UPDATE_ROLE,
      variables: { roleId, input: { name: "Editor X" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateRole.name).toBe("Editor X");
    expect(body.data?.updateRole.description).toBe("Edits things");
  });

  it("deleteRole on a role with active workspace memberships returns CONFLICT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const created = await postGraphQL<{
      createRole: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "Editor",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: me.auth,
    });
    const roleId = created.data?.createRole.id ?? "";

    // Assign the role to a second member so the role has an active reference
    // without demoting the caller (who must keep Owner permissions to call
    // `deleteRole` and reach the CONFLICT branch).
    const other = await registerGraphQLUser(testApp.app);
    await insertTestMembership(testApp.getDb(), {
      workspaceId: wsId,
      userId: other.id,
      roleId,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: DELETE_ROLE,
      variables: { roleId },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "CONFLICT");
  });

  it("updateRolePermissions with empty array on an assigned role returns INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const created = await postGraphQL<{
      createRole: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "Editor",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: me.auth,
    });
    const roleId = created.data?.createRole.id ?? "";

    // Assign the role to a second member so the empty-permissions update has
    // an "assigned" target without demoting the caller's Owner role.
    const other = await registerGraphQLUser(testApp.app);
    await insertTestMembership(testApp.getDb(), {
      workspaceId: wsId,
      userId: other.id,
      roleId,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_PERMISSIONS,
      variables: { roleId, permissionKeys: [] },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("createRole and updateRolePermissions write canonical metadata", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const created = await postGraphQL<{
      createRole: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "Operator",
          permissionKeys: ["workspace.view", "workspace.update"],
        },
      },
      headers: me.auth,
    });
    const roleId = created.data?.createRole.id ?? "";

    const db = testApp.getDb();
    const createdRows = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "role.created"),
        ),
      );
    expect(createdRows).toHaveLength(1);
    const createdMeta = createdRows[0]?.metadata as Record<string, unknown>;
    expect(createdMeta).toMatchObject({
      role_id: roleId,
      scope: "workspace",
      is_system: false,
      workspace_id: wsId,
      name: "Operator",
      initial_permission_count: 2,
    });

    await postGraphQL({
      app: testApp.app,
      query: UPDATE_PERMISSIONS,
      variables: {
        roleId,
        permissionKeys: ["workspace.view"],
      },
      headers: me.auth,
    });

    const permsRows = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "role.permissions_changed"),
        ),
      );
    expect(permsRows).toHaveLength(1);
    const permsMeta = permsRows[0]?.metadata as Record<string, unknown>;
    expect(permsMeta).toMatchObject({
      role_id: roleId,
      scope: "workspace",
      is_system: false,
      workspace_id: wsId,
      added: [],
      removed: ["workspace.update"],
      final_count: 1,
    });
    expect(permsMeta).not.toHaveProperty("finalCount");
  });

  it("permissionCatalog returns catalog entries including workspace.update", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createProGraphQLWorkspace(testApp, me.auth);
    const body = await postGraphQL<{
      permissionCatalog: Array<{ key: string }>;
    }>({
      app: testApp.app,
      query: PERMISSION_CATALOG,
      variables: { workspaceId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.permissionCatalog.length).toBeGreaterThan(0);
    expect(
      body.data?.permissionCatalog.find((p) => p.key === "workspace.update"),
    ).toBeDefined();
  });

  it("permissionCatalog hides workspaces from non-members (anti-enumeration)", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const outsider = await registerGraphQLUser(testApp.app);
    const workspaceId = await createProGraphQLWorkspace(testApp, owner.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: PERMISSION_CATALOG,
      variables: { workspaceId },
      headers: outsider.auth,
    });

    expectGraphQLErrorCode(body, "NOT_FOUND");
  });

  it("role query returns only roles visible in the requested workspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createProGraphQLWorkspace(testApp, owner.auth);
    const otherWorkspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Other Workspace",
    );

    const created = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId,
        input: {
          scope: "WORKSPACE",
          name: "Scoped Role",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(created);
    const roleId = created.data?.createRole.id;
    expect(roleId).toBeDefined();
    if (!roleId) throw new Error("Expected createRole to return id");

    const visible = await postGraphQL<{ role: { id: string } | null }>({
      app: testApp.app,
      query: ROLE_QUERY,
      variables: { workspaceId, roleId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(visible);
    expect(visible.data?.role?.id).toBe(roleId);

    const isolated = await postGraphQL<{ role: { id: string } | null }>({
      app: testApp.app,
      query: ROLE_QUERY,
      variables: { workspaceId: otherWorkspaceId, roleId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(isolated);
    expect(isolated.data?.role).toBeNull();
  });

  it("resolves workspace-role assignment counts, members, and open invitations without cross-workspace leakage", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const otherWsId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Other Workspace",
    );

    const created = await postGraphQL<{
      createRole: { id: string };
    }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "WORKSPACE",
          name: "Workspace Assignee",
          permissionKeys: ["workspace.view"],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(created);
    const roleId = created.data?.createRole.id ?? "";

    const db = testApp.getDb();
    const [activeUser, removedUser, otherUser] = await Promise.all([
      registerGraphQLUser(testApp.app),
      registerGraphQLUser(testApp.app),
      registerGraphQLUser(testApp.app),
    ]);
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: activeUser.id,
      roleId,
    });
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: removedUser.id,
      roleId,
      status: "removed",
      removedAt: new Date(),
    });
    await insertTestMembership(db, {
      workspaceId: otherWsId,
      userId: otherUser.id,
      roleId,
    });

    await testApp.repos.workspaceInvitations.create({
      workspaceId: wsId,
      email: "open@example.com",
      roleId,
      tokenHash: "a".repeat(24),
      invitedBy: owner.id,
      expiresAt: new Date("2099-01-01T00:00:00.000Z"),
    });
    await testApp.repos.workspaceInvitations.create({
      workspaceId: wsId,
      email: "expired@example.com",
      roleId,
      tokenHash: "b".repeat(24),
      invitedBy: owner.id,
      expiresAt: new Date("2000-01-01T00:00:00.000Z"),
    });
    await testApp.repos.workspaceInvitations.create({
      workspaceId: otherWsId,
      email: "other@example.com",
      roleId,
      tokenHash: "c".repeat(24),
      invitedBy: owner.id,
      expiresAt: new Date("2099-01-01T00:00:00.000Z"),
    });
    const activeEmail = await loadUserEmail(testApp, activeUser.id);

    const body = await postGraphQL<RoleAssignmentsResponse>({
      app: testApp.app,
      query: ROLE_ASSIGNMENTS_QUERY,
      variables: { workspaceId: wsId },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    const role = body.data?.roles.find((row) => row.id === roleId);
    expect(role?.assignedMemberCount).toBe(2);
    expect(role?.assignedMembers.totalCount).toBe(1);
    expect(
      role?.assignedMembers.edges.map((edge) => edge.node.user.email),
    ).toEqual([activeEmail]);
    expect(role?.assignedInvitations.totalCount).toBe(1);
    expect(
      role?.assignedInvitations.edges.map((edge) => edge.node.email),
    ).toEqual(["open@example.com"]);
    expect(role?.assignedEventMemberships.totalCount).toBe(0);
  });

  it("resolves event-role assignment counts and event memberships by workspace context", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const otherWsId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Other Event Workspace",
    );
    const db = testApp.getDb();
    const workspaceRole = await getSystemRole(db, "workspace", "viewer");
    const eventRole = await getSystemRole(db, "event", "event_manager");
    const [targetUser, otherUser] = await Promise.all([
      registerGraphQLUser(testApp.app),
      registerGraphQLUser(testApp.app),
    ]);
    const [membership, otherMembership] = await Promise.all([
      insertTestMembership(db, {
        workspaceId: wsId,
        userId: targetUser.id,
        roleId: workspaceRole.id,
      }),
      insertTestMembership(db, {
        workspaceId: otherWsId,
        userId: otherUser.id,
        roleId: workspaceRole.id,
      }),
    ]);
    const [event, otherEvent] = await Promise.all([
      createGraphQLEvent(testApp.app, owner.auth, {
        workspaceId: wsId,
        name: "Assigned Event",
      }),
      createGraphQLEvent(testApp.app, owner.auth, {
        workspaceId: otherWsId,
        name: "Other Event",
      }),
    ]);
    const eventMembership = await insertTestEventMembership(db, {
      workspaceId: wsId,
      eventId: event.id,
      workspaceMembershipId: membership.id,
      roleId: eventRole.id,
      createdBy: owner.id,
    });
    await insertTestEventMembership(db, {
      workspaceId: otherWsId,
      eventId: otherEvent.id,
      workspaceMembershipId: otherMembership.id,
      roleId: eventRole.id,
      createdBy: owner.id,
    });
    const targetEmail = await loadUserEmail(testApp, targetUser.id);

    const body = await postGraphQL<RoleAssignmentsResponse>({
      app: testApp.app,
      query: ROLE_ASSIGNMENTS_QUERY,
      variables: { workspaceId: wsId },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    const role = body.data?.roles.find((row) => row.id === eventRole.id);
    expect(role?.assignedMemberCount).toBe(1);
    expect(role?.assignedMembers.totalCount).toBe(0);
    expect(role?.assignedInvitations.totalCount).toBe(0);
    expect(role?.assignedEventMemberships.totalCount).toBe(1);
    expect(role?.assignedEventMemberships.edges[0]?.node.id).toBe(
      eventMembership.id,
    );
    expect(role?.assignedEventMemberships.edges[0]?.node.event.name).toBe(
      "Assigned Event",
    );
    expect(
      role?.assignedEventMemberships.edges[0]?.node.workspaceMember.user.email,
    ).toBe(targetEmail);
  });
});

type RoleAssignmentsResponse = {
  roles: Array<{
    id: string;
    name: string;
    scope: "WORKSPACE" | "EVENT";
    assignedMemberCount: number;
    assignedMembers: {
      totalCount: number;
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      edges: Array<{
        cursor: string;
        node: { id: string; user: { email: string } };
      }>;
    };
    assignedInvitations: {
      totalCount: number;
      edges: Array<{
        cursor: string;
        node: { id: string; email: string };
      }>;
    };
    assignedEventMemberships: {
      totalCount: number;
      edges: Array<{
        cursor: string;
        node: {
          id: string;
          event: { id: string; name: string };
          workspaceMember: { id: string; user: { email: string } };
        };
      }>;
    };
  }>;
};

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
