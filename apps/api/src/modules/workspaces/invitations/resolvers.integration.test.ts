import {
  activityLog,
  eventMemberships,
  roles,
  workspaceInvitations,
  workspaceMemberships,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import {
  ACCEPT_WORKSPACE_INVITATION_MUTATION,
  getUserEmail,
  INVITE_WORKSPACE_MEMBER_MUTATION,
  insertInvitationWithToken,
  LIST_WORKSPACE_INVITATIONS_QUERY,
  REVOKE_WORKSPACE_INVITATION_MUTATION,
} from "@test/helpers/invitations";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

describeWithTestApp("invitation resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("inviteWorkspaceMember creates a hashed-token row, returns PENDING, and writes workspace.member_invited", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const before = Date.now();
    const body = await postGraphQL<{
      inviteWorkspaceMember: {
        invitation: { id: string; email: string; status: string };
        emailSent: boolean;
      };
    }>({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "Invitee@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    const inv = body.data?.inviteWorkspaceMember.invitation;
    expect(inv?.email).toBe("invitee@example.com");
    expect(inv?.status).toBe("PENDING");
    // A first-time invite enqueues a fresh (non-deduped) invitation email.
    expect(body.data?.inviteWorkspaceMember.emailSent).toBe(true);

    const serialized = JSON.stringify(body);
    expect(serialized).not.toMatch(/tokenHash/i);
    expect(serialized).not.toMatch(/token_hash/i);
    expect(serialized).not.toMatch(/inviteLink/i);

    const rows = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.workspaceId, wsId));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash.length).toBeGreaterThan(0);
    const expiresInMs = (rows[0]?.expiresAt.getTime() ?? 0) - before;
    expect(expiresInMs).toBeGreaterThan(14 * 24 * 60 * 60 * 1000 - 60_000);
    expect(expiresInMs).toBeLessThan(14 * 24 * 60 * 60 * 1000 + 60_000);

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.member_invited"),
        ),
      );
    expect(activities).toHaveLength(1);
    expect(activities[0]?.targetType).toBe("workspace_invitation");
    expect(activities[0]?.targetId).toBe(inv?.id);
    const meta = activities[0]?.metadata as Record<string, unknown>;
    expect(meta.email).toBe("invitee@example.com");
    expect(meta).not.toHaveProperty("event_grants");
    expect(meta.role_id).toBe(viewerRole.id);
    expect(typeof meta.expires_at).toBe("string");
    expect(JSON.stringify(meta)).not.toMatch(/token/i);
    expect(meta).not.toHaveProperty("tokenHash");
    expect(meta).not.toHaveProperty("inviteLink");
  });

  it("inviteWorkspaceMember stores pending event grants and exposes safe read fields", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Invite Grant Event",
    });

    const body = await postGraphQL<{
      inviteWorkspaceMember: {
        invitation: {
          id: string;
          eventAccessSummary: {
            allEvents: boolean;
            specificEventCount: number;
          };
          eventGrants: Array<{
            event: { id: string };
            role: { id: string };
            grantedBy: { id: string };
            createdAt: string;
          }>;
        };
      };
    }>({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "event-grant@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: eventViewerRole.id }],
        },
      },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    const invitation = body.data?.inviteWorkspaceMember.invitation;
    expect(invitation?.eventAccessSummary).toEqual({
      allEvents: false,
      specificEventCount: 1,
    });
    expect(invitation?.eventGrants).toMatchObject([
      {
        event: { id: event.id },
        role: { id: eventViewerRole.id },
        grantedBy: { id: owner.id },
      },
    ]);
    expect(invitation?.eventGrants[0]?.createdAt).toBeTruthy();
    expect(JSON.stringify(body)).not.toMatch(/token|tokenHash|inviteLink/i);

    const rows = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, invitation?.id ?? ""));
    expect(rows[0]?.eventGrants).toMatchObject([
      {
        eventId: event.id,
        roleId: eventViewerRole.id,
        grantedBy: owner.id,
      },
    ]);
  });

  it("inviteWorkspaceMember requires event.members.manage for pending event grants", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const inviter = await registerGraphQLUser(testApp.app);
    const inviteWorkspaceRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "Inviter",
        permissions: [
          "workspace.view",
          "workspace.members.view",
          "workspace.members.invite",
        ],
      })
      .returning()
      .then(([row]) => row);
    if (!inviteWorkspaceRole) throw new Error("missing role");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: inviter.id,
      roleId: inviteWorkspaceRole.id,
    });
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Protected Event",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "blocked-event-grant@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: eventViewerRole.id }],
        },
      },
      headers: inviter.auth,
    });

    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("inviteWorkspaceMember rejects an event-scope role", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const eventRole = await getSystemRole(db, "event", "event_manager");

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "e@example.com", roleId: eventRole.id },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("inviteWorkspaceMember rejects a deleted custom workspace role", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();

    const customRows = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "Auditor",
        permissions: [],
        deletedAt: new Date(),
      })
      .returning();
    const customRoleId = customRows[0]?.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "e@example.com", roleId: customRoleId },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("inviteWorkspaceMember rejects a custom role from a different workspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsA = await createProGraphQLWorkspace(testApp, owner.auth, "Alpha");
    const wsB = await createProGraphQLWorkspace(testApp, owner.auth, "Beta");
    const db = testApp.getDb();

    const customRows = await db
      .insert(roles)
      .values({
        workspaceId: wsB,
        scope: "workspace",
        name: "Auditor",
        permissions: [],
      })
      .returning();
    const customRoleId = customRows[0]?.id ?? "";

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsA,
        input: { email: "e@example.com", roleId: customRoleId },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("inviteWorkspaceMember is FORBIDDEN when a non-Owner tries to assign the Owner role", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();

    const admin = await registerGraphQLUser(testApp.app);
    const adminRole = await getSystemRole(db, "workspace", "admin");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: admin.id,
      roleId: adminRole.id,
    });

    const ownerRole = await getSystemRole(db, "workspace", "owner");

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "e@example.com", roleId: ownerRole.id },
      },
      headers: admin.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("inviteWorkspaceMember is FORBIDDEN when a non-Owner assigns a privileged custom role", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();

    const admin = await registerGraphQLUser(testApp.app);
    const adminRole = await getSystemRole(db, "workspace", "admin");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: admin.id,
      roleId: adminRole.id,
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
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "privileged@example.com",
          roleId: privilegedRole.id,
        },
      },
      headers: admin.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("inviteWorkspaceMember is CONFLICT when normalized email already has an active membership", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();

    const existing = await registerGraphQLUser(testApp.app);
    const existingEmail = await getUserEmail(db, existing.id);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: existing.id,
      roleId: viewerRole.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          // Same address, mixed casing — normalization should match.
          email: existingEmail.toUpperCase(),
          roleId: viewerRole.id,
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "CONFLICT");
  });

  it("inviteWorkspaceMember supersedes a prior active invitation and writes a `superseded_by_resend` revoked row", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const first = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "again@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    const firstId = first.data?.inviteWorkspaceMember.invitation.id ?? "";

    const second = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "again@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    const secondId = second.data?.inviteWorkspaceMember.invitation.id ?? "";
    expect(secondId).not.toBe(firstId);

    const firstRow = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, firstId));
    expect(firstRow[0]?.revokedAt).not.toBeNull();

    const revokeActivities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.invitation_revoked"),
        ),
      );
    expect(revokeActivities).toHaveLength(1);
    expect(revokeActivities[0]?.targetId).toBe(firstId);
    const meta = revokeActivities[0]?.metadata as Record<string, unknown>;
    expect(meta).toEqual({ reason: "superseded_by_resend" });

    const inviteActivities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.member_invited"),
        ),
      );
    expect(inviteActivities).toHaveLength(2);
  });

  it("acceptWorkspaceInvitation creates an active membership and writes workspace.member_joined", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();

    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const invitation = await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "A".repeat(24),
    });

    const body = await postGraphQL<{
      acceptWorkspaceInvitation: {
        id: string;
        status: string;
        user: { id: string };
        workspace: { id: string };
      };
    }>({
      app: testApp.app,
      query: ACCEPT_WORKSPACE_INVITATION_MUTATION,
      variables: { input: { token: "A".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(body);
    const result = body.data?.acceptWorkspaceInvitation;
    expect(result?.workspace.id).toBe(wsId);
    expect(result?.status).toBe("ACTIVE");
    expect(result?.user.id).toBe(invitee.id);
    const membershipId = result?.id ?? "";

    const refreshedInvitation = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, invitation.id));
    expect(refreshedInvitation[0]?.acceptedAt).not.toBeNull();
    expect(refreshedInvitation[0]?.acceptedBy).toBe(invitee.id);

    const newMembership = await db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, wsId),
          eq(workspaceMemberships.userId, invitee.id),
        ),
      );
    expect(newMembership).toHaveLength(1);
    expect(newMembership[0]?.status).toBe("active");

    const joined = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.member_joined"),
        ),
      );
    expect(joined).toHaveLength(1);
    expect(joined[0]?.targetId).toBe(membershipId);
    const meta = joined[0]?.metadata as Record<string, unknown>;
    expect(meta.invitation_id).toBe(invitation.id);
    expect(meta.role_id).toBe(viewerRole.id);

    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, membershipId));
    expect(ems).toHaveLength(0);
  });

  it("acceptWorkspaceInvitation materializes pending event grants as event memberships", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();

    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Accepted Grant Event",
    });

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "B".repeat(24),
      eventGrants: [
        {
          eventId: event.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt: new Date().toISOString(),
        },
      ],
    });

    const body = await postGraphQL<{
      acceptWorkspaceInvitation: { id: string; status: string };
    }>({
      app: testApp.app,
      query: ACCEPT_WORKSPACE_INVITATION_MUTATION,
      variables: { input: { token: "B".repeat(24) } },
      headers: invitee.auth,
    });

    expectNoGraphQLErrors(body);
    const membershipId = body.data?.acceptWorkspaceInvitation.id ?? "";

    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, membershipId));
    expect(ems).toHaveLength(1);
    expect(ems[0]).toMatchObject({
      workspaceId: wsId,
      eventId: event.id,
      roleId: eventViewerRole.id,
      createdBy: owner.id,
    });

    const grantedActivities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "event.membership_granted"),
        ),
      );
    expect(grantedActivities).toHaveLength(1);
    const metadata = grantedActivities[0]?.metadata as Record<string, unknown>;
    expect(metadata).toMatchObject({
      workspace_membership_id: membershipId,
      role_id: eventViewerRole.id,
      event_id: event.id,
    });
    expect(JSON.stringify(metadata)).not.toMatch(/token|password|secret/i);
  });

  it("acceptWorkspaceInvitation rejects a second accept of the same token", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "C".repeat(24),
    });

    const first = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_WORKSPACE_INVITATION_MUTATION,
      variables: { input: { token: "C".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(first);

    const second = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_WORKSPACE_INVITATION_MUTATION,
      variables: { input: { token: "C".repeat(24) } },
      headers: invitee.auth,
    });
    expectGraphQLErrorCode(second, "INVITATION_ALREADY_ACCEPTED");

    const memberships = await db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, wsId),
          eq(workspaceMemberships.userId, invitee.id),
        ),
      );
    expect(memberships).toHaveLength(1);
  });

  it("acceptWorkspaceInvitation rejects an expired token", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "D".repeat(24),
      expiresAt: new Date("2000-01-01T00:00:00.000Z"),
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_WORKSPACE_INVITATION_MUTATION,
      variables: { input: { token: "D".repeat(24) } },
      headers: invitee.auth,
    });
    expectGraphQLErrorCode(body, "INVITATION_EXPIRED");
  });

  it("acceptWorkspaceInvitation rejects a revoked token", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "E".repeat(24),
      revokedAt: new Date(),
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_WORKSPACE_INVITATION_MUTATION,
      variables: { input: { token: "E".repeat(24) } },
      headers: invitee.auth,
    });
    expectGraphQLErrorCode(body, "INVITATION_REVOKED");
  });

  it("acceptWorkspaceInvitation rejects when caller email does not match invitation email", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const invitee = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "someone-else@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "F".repeat(24),
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_WORKSPACE_INVITATION_MUTATION,
      variables: { input: { token: "F".repeat(24) } },
      headers: invitee.auth,
    });
    expectGraphQLErrorCode(body, "INVITATION_EMAIL_MISMATCH");
  });

  it("revokeWorkspaceInvitation rejects an already-accepted invitation", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const invitee = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const invitation = await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "accepted@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "G".repeat(24),
      acceptedAt: new Date(),
      acceptedBy: invitee.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: REVOKE_WORKSPACE_INVITATION_MUTATION,
      variables: { invitationId: invitation.id },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("revokeWorkspaceInvitation sets revokedAt and writes `manual` activity", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const invitation = await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "pending@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "H".repeat(24),
    });

    const body = await postGraphQL<{
      revokeWorkspaceInvitation: { id: string; status: string };
    }>({
      app: testApp.app,
      query: REVOKE_WORKSPACE_INVITATION_MUTATION,
      variables: { invitationId: invitation.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.revokeWorkspaceInvitation.status).toBe("REVOKED");

    const refreshed = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, invitation.id));
    expect(refreshed[0]?.revokedAt).not.toBeNull();

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.invitation_revoked"),
        ),
      );
    expect(activities).toHaveLength(1);
    expect(activities[0]?.targetId).toBe(invitation.id);
    const meta = activities[0]?.metadata as Record<string, unknown>;
    expect(meta).toEqual({ reason: "manual" });
  });

  it("workspaceInvitations derives PENDING/ACCEPTED/REVOKED/EXPIRED and filters by include flags", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const futureExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const pastExpiry = new Date("2000-01-01T00:00:00.000Z");

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "pending@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "p",
      expiresAt: futureExpiry,
    });
    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "accepted@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "a",
      expiresAt: futureExpiry,
      acceptedAt: new Date(),
      acceptedBy: owner.id,
    });
    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "revoked@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "r",
      expiresAt: futureExpiry,
      revokedAt: new Date(),
    });
    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "expired@example.com",
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "e",
      expiresAt: pastExpiry,
    });

    const all = await postGraphQL<{
      workspaceInvitations: Array<{ email: string; status: string }>;
    }>({
      app: testApp.app,
      query: LIST_WORKSPACE_INVITATIONS_QUERY,
      variables: {
        workspaceId: wsId,
        includeAccepted: true,
        includeRevoked: true,
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(all);
    const byEmail = new Map(
      all.data?.workspaceInvitations.map((row) => [row.email, row.status]),
    );
    expect(byEmail.get("pending@example.com")).toBe("PENDING");
    expect(byEmail.get("accepted@example.com")).toBe("ACCEPTED");
    expect(byEmail.get("revoked@example.com")).toBe("REVOKED");
    expect(byEmail.get("expired@example.com")).toBe("EXPIRED");

    const defaults = await postGraphQL<{
      workspaceInvitations: Array<{ email: string; status: string }>;
    }>({
      app: testApp.app,
      query: LIST_WORKSPACE_INVITATIONS_QUERY,
      variables: { workspaceId: wsId },
      headers: owner.auth,
    });
    const defaultEmails = new Set(
      defaults.data?.workspaceInvitations.map((row) => row.email),
    );
    expect(defaultEmails.has("pending@example.com")).toBe(true);
    expect(defaultEmails.has("expired@example.com")).toBe(true);
    expect(defaultEmails.has("accepted@example.com")).toBe(false);
    expect(defaultEmails.has("revoked@example.com")).toBe(false);

    expect(JSON.stringify(all)).not.toMatch(/tokenHash/i);
    expect(JSON.stringify(all)).not.toMatch(/token_hash/i);
    expect(JSON.stringify(all)).not.toMatch(/inviteLink/i);
  });

  it("eventAccessSummary.specificEventCount ignores stale grants", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const workspaceViewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");

    const activeEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Active Event",
    });
    const archivedEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Archived Event",
    });
    await testApp.repos.events.setStatus({
      id: archivedEvent.id,
      status: "archived",
      archivedAt: new Date(),
    });

    const grantedAt = new Date().toISOString();
    // Insert directly (the invite mutation rejects archived-event grants); the
    // grant becomes stale only after the event is archived, mirroring reality.
    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: "stale-grant@example.com",
      roleId: workspaceViewerRole.id,
      invitedBy: owner.id,
      rawToken: "stale-grant",
      eventGrants: [
        {
          eventId: activeEvent.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt,
        },
        {
          eventId: archivedEvent.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt,
        },
      ],
    });

    const body = await postGraphQL<{
      workspaceInvitations: Array<{
        email: string;
        eventAccessSummary: { allEvents: boolean; specificEventCount: number };
      }>;
    }>({
      app: testApp.app,
      query: /* GraphQL */ `
        query ListWithSummary($workspaceId: ID!) {
          workspaceInvitations(workspaceId: $workspaceId) {
            email
            eventAccessSummary { allEvents specificEventCount }
          }
        }
      `,
      variables: { workspaceId: wsId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    const invitation = body.data?.workspaceInvitations.find(
      (row) => row.email === "stale-grant@example.com",
    );
    // Two grants stored, but the archived-event grant is stale -> count is 1.
    expect(invitation?.eventAccessSummary.specificEventCount).toBe(1);
  });
});
