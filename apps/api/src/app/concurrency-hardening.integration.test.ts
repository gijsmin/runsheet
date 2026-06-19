import { hashInvitationToken } from "@runsheet/auth/hashing";
import type { Db } from "@runsheet/database";
import {
  eventMemberships,
  users,
  workspaceInvitations,
  workspaceMemberships,
  workspaces,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import { createGraphQLEvent } from "@test/helpers/events";
import {
  expectGraphQLErrorCode,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { env } from "@/app/config";

const CREATE_WORKSPACE = /* GraphQL */ `
  mutation CW($input: CreateWorkspaceInput!) {
    createWorkspace(input: $input) { id slug }
  }
`;

const INVITE_MEMBER = /* GraphQL */ `
  mutation Invite($workspaceId: ID!, $input: InviteWorkspaceMemberInput!) {
    inviteWorkspaceMember(workspaceId: $workspaceId, input: $input) {
      invitation { id }
    }
  }
`;

const ACCEPT_INVITATION = /* GraphQL */ `
  mutation Accept($input: AcceptWorkspaceInvitationInput!) {
    acceptWorkspaceInvitation(input: $input) { id }
  }
`;

const GRANT_EVENT_MEMBERSHIP = /* GraphQL */ `
  mutation Grant($input: GrantEventMembershipInput!) {
    grantEventMembership(input: $input) { id }
  }
`;

describeWithTestApp("concurrency hardening", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("concurrent createWorkspace calls with the same name resolve to unique slugs", async () => {
    const user = await registerGraphQLUser(testApp.app);
    const [first, second] = await Promise.all([
      postGraphQL<{ createWorkspace: { id: string; slug: string } }>({
        app: testApp.app,
        query: CREATE_WORKSPACE,
        variables: { input: { name: "Same Name" } },
        headers: user.auth,
      }),
      postGraphQL<{ createWorkspace: { id: string; slug: string } }>({
        app: testApp.app,
        query: CREATE_WORKSPACE,
        variables: { input: { name: "Same Name" } },
        headers: user.auth,
      }),
    ]);

    const slugs: string[] = [];
    const successes = [first, second].filter((res) => !res.errors);
    expect(successes.length).toBeGreaterThanOrEqual(1);
    for (const res of successes) {
      const slug = res.data?.createWorkspace.slug;
      if (slug) slugs.push(slug);
    }

    const db = testApp.getDb();
    const rows = await db.select().from(workspaces);
    const persistedSlugs = rows.map((r) => r.slug);
    const dedup = new Set(persistedSlugs);
    expect(dedup.size).toBe(persistedSlugs.length);
    for (const slug of slugs) expect(persistedSlugs).toContain(slug);
  });

  it("concurrent acceptWorkspaceInvitation creates exactly one membership", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await fetchUserEmail(db, invitee.id);

    const inviteBody = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MEMBER,
      variables: {
        workspaceId: wsId,
        input: { email: inviteeEmail, roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    const invitationId =
      inviteBody.data?.inviteWorkspaceMember.invitation.id ?? "";
    expect(invitationId).toBeTruthy();

    const rawToken = "concurrency-test-token-a";
    await db
      .update(workspaceInvitations)
      .set({ tokenHash: hashInvitationToken(rawToken, env.TOKEN_SECRET) })
      .where(eq(workspaceInvitations.id, invitationId));

    const [first, second] = await Promise.all([
      postGraphQL<{ acceptWorkspaceInvitation: { id: string } }>({
        app: testApp.app,
        query: ACCEPT_INVITATION,
        variables: { input: { token: rawToken } },
        headers: invitee.auth,
      }),
      postGraphQL<{ acceptWorkspaceInvitation: { id: string } }>({
        app: testApp.app,
        query: ACCEPT_INVITATION,
        variables: { input: { token: rawToken } },
        headers: invitee.auth,
      }),
    ]);

    const successes = [first, second].filter((res) => !res.errors);
    const failures = [first, second].filter((res) => res.errors);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    const code = failures[0]?.errors?.[0]?.extensions?.code;
    expect(["INVITATION_ALREADY_ACCEPTED", "CONFLICT"]).toContain(code);

    const memberships = await db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, wsId),
          eq(workspaceMemberships.userId, invitee.id),
        ),
      );
    const active = memberships.filter((m) => m.status !== "removed");
    expect(active).toHaveLength(1);
  });

  it("concurrent grantEventMembership for the same triple yields at most one row", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Race Event",
    });

    const db = testApp.getDb();
    const viewerWorkspaceRole = await getSystemRole(db, "workspace", "viewer");
    const eventManagerRole = await getSystemRole(db, "event", "event_manager");
    const member = await registerGraphQLUser(testApp.app);
    const memberMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: viewerWorkspaceRole.id,
    });

    const input = {
      eventId: event.id,
      workspaceMembershipId: memberMembership.id,
      roleId: eventManagerRole.id,
    };
    const [first, second] = await Promise.all([
      postGraphQL<{ grantEventMembership: { id: string } }>({
        app: testApp.app,
        query: GRANT_EVENT_MEMBERSHIP,
        variables: { input },
        headers: owner.auth,
      }),
      postGraphQL<{ grantEventMembership: { id: string } }>({
        app: testApp.app,
        query: GRANT_EVENT_MEMBERSHIP,
        variables: { input },
        headers: owner.auth,
      }),
    ]);

    const successes = [first, second].filter((res) => !res.errors);
    const failures = [first, second].filter((res) => res.errors);
    expect(successes.length).toBe(1);
    expect(failures.length).toBe(1);
    expectGraphQLErrorCode(failures[0]!, "CONFLICT");

    const rows = await db
      .select()
      .from(eventMemberships)
      .where(
        and(
          eq(eventMemberships.workspaceMembershipId, memberMembership.id),
          eq(eventMemberships.eventId, event.id),
          eq(eventMemberships.roleId, eventManagerRole.id),
        ),
      );
    expect(rows).toHaveLength(1);
  });
});

const fetchUserEmail = async (db: Db, userId: string): Promise<string> => {
  const rows = await db.select().from(users).where(eq(users.id, userId));
  const email = rows[0]?.email;
  if (!email) throw new Error(`fetchUserEmail: missing user ${userId}`);
  return email;
};
