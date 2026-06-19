import { activityLog } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import {
  expectNoSensitiveActivityMetadata,
  listActivityForWorkspace,
} from "@test/helpers/activity";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLEvent,
  createGraphQLEventDate,
  grantGraphQLEventMembership,
} from "@test/helpers/events";
import {
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import type { ActivityType } from "@/core/activity/types";

const UPDATE_WORKSPACE = /* GraphQL */ `
  mutation UpdateWorkspace($workspaceId: ID!, $input: UpdateWorkspaceInput!) {
    updateWorkspace(workspaceId: $workspaceId, input: $input) { id name }
  }
`;

const INVITE_MEMBER = /* GraphQL */ `
  mutation InviteMember($workspaceId: ID!, $input: InviteWorkspaceMemberInput!) {
    inviteWorkspaceMember(workspaceId: $workspaceId, input: $input) {
      invitation { id email }
    }
  }
`;

const REVOKE_INVITATION = /* GraphQL */ `
  mutation RevokeInvitation($invitationId: ID!) {
    revokeWorkspaceInvitation(invitationId: $invitationId) { id }
  }
`;

const CREATE_ROLE = /* GraphQL */ `
  mutation CreateRole($workspaceId: ID!, $input: CreateRoleInput!) {
    createRole(workspaceId: $workspaceId, input: $input) { id }
  }
`;

const UPDATE_ROLE_PERMISSIONS = /* GraphQL */ `
  mutation UpdatePerms($roleId: ID!, $permissionKeys: [String!]!) {
    updateRolePermissions(roleId: $roleId, permissionKeys: $permissionKeys) {
      id permissions { key }
    }
  }
`;

const DELETE_EVENT = /* GraphQL */ `
  mutation DeleteEvent($eventId: ID!) {
    deleteEvent(eventId: $eventId) { id }
  }
`;

const REVOKE_EVENT_MEMBERSHIP = /* GraphQL */ `
  mutation RevokeEM($eventMembershipId: ID!) {
    revokeEventMembership(eventMembershipId: $eventMembershipId)
  }
`;

const REPRESENTATIVE_TYPES = [
  "workspace.created",
  "workspace.updated",
  "workspace.member_invited",
  "workspace.invitation_revoked",
  "role.created",
  "role.permissions_changed",
  "event.created",
  "event.date_created",
  "event.deleted",
  "event.membership_granted",
  "event.membership_revoked",
];

describeWithTestApp("activity metadata hardening", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("representative mutations produce sensitive-key-free activity covering every category", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);

    const updateBody = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: { workspaceId: wsId, input: { name: "Renamed" } },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(updateBody);

    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const inviteBody = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MEMBER,
      variables: {
        workspaceId: wsId,
        input: { email: "guest@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    const invitationId =
      inviteBody.data?.inviteWorkspaceMember.invitation.id ?? "";
    expect(invitationId).toBeTruthy();

    const revokeInvBody = await postGraphQL({
      app: testApp.app,
      query: REVOKE_INVITATION,
      variables: { invitationId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(revokeInvBody);

    const createRoleBody = await postGraphQL<{ createRole: { id: string } }>({
      app: testApp.app,
      query: CREATE_ROLE,
      variables: {
        workspaceId: wsId,
        input: {
          scope: "EVENT",
          name: "Event Squad",
          permissionKeys: ["event.view"],
        },
      },
      headers: owner.auth,
    });
    const customRoleId = createRoleBody.data?.createRole.id ?? "";
    expect(customRoleId).toBeTruthy();

    const updatePermsBody = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ROLE_PERMISSIONS,
      variables: {
        roleId: customRoleId,
        permissionKeys: ["event.view", "event.update"],
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(updatePermsBody);

    const eventToDelete = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Doomed",
    });
    const eventForMembership = await createGraphQLEvent(
      testApp.app,
      owner.auth,
      { workspaceId: wsId, name: "Keeper" },
    );
    await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId: eventForMembership.id,
      startsAt: new Date(Date.now() + 60 * 60_000),
      endsAt: new Date(Date.now() + 2 * 60 * 60_000),
      name: "Day 1",
      isShowDay: true,
    });

    const deleteEventBody = await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId: eventToDelete.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(deleteEventBody);

    const member = await registerGraphQLUser(testApp.app);
    const memberMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: viewerRole.id,
    });
    const granted = await grantGraphQLEventMembership(testApp.app, owner.auth, {
      eventId: eventForMembership.id,
      workspaceMembershipId: memberMembership.id,
      roleId: customRoleId,
    });

    const revokeMembershipBody = await postGraphQL({
      app: testApp.app,
      query: REVOKE_EVENT_MEMBERSHIP,
      variables: { eventMembershipId: granted.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(revokeMembershipBody);

    const rows = await listActivityForWorkspace(db, { workspaceId: wsId });
    expectNoSensitiveActivityMetadata(rows);

    const observedTypes = new Set(rows.map((row) => row.type));
    for (const expected of REPRESENTATIVE_TYPES) {
      expect(observedTypes, `missing activity type ${expected}`).toContain(
        expected,
      );
    }
  });

  it("keeps security-critical metadata safe", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);

    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const invite = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MEMBER,
      variables: {
        workspaceId: wsId,
        input: { email: "spot@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    const invitationId = invite.data?.inviteWorkspaceMember.invitation.id ?? "";
    const inviteRow = await singleActivity(
      db,
      "workspace.member_invited",
      invitationId,
    );
    expectKeysAbsent(inviteRow.metadata, [
      "token",
      "token_hash",
      "tokenHash",
      "inviteLink",
      "invite_link",
      "url",
    ]);

    const eventForDelete = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Doomed",
    });
    await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId: eventForDelete.id },
      headers: owner.auth,
    });
    const deletedRow = await singleActivity(
      db,
      "event.deleted",
      eventForDelete.id,
    );
    expect((deletedRow.metadata as { prior_status: string }).prior_status).toBe(
      "draft",
    );
  });
});

const singleActivity = async (
  db: Awaited<ReturnType<TestApp["getDb"]>>,
  type: ActivityType,
  targetId: string,
) => {
  const rows = await db
    .select()
    .from(activityLog)
    .where(eq(activityLog.type, type));
  const match = rows.find((r) => r.targetId === targetId);
  if (!match) {
    throw new Error(`no ${type} activity for target ${targetId}`);
  }
  return match;
};

const expectKeysAbsent = (metadata: unknown, keys: string[]): void => {
  const obj = metadata as Record<string, unknown>;
  for (const key of keys) {
    expect(Object.hasOwn(obj, key), `metadata must not have key ${key}`).toBe(
      false,
    );
  }
};
