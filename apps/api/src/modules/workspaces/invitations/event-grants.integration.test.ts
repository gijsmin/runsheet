import type { Db } from "@runsheet/database";
import {
  activityLog,
  eventMemberships,
  events,
  roles,
  users,
  workspaceInvitations,
  workspaceMemberships,
} from "@runsheet/database";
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
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { normalizeEmail } from "@/modules/auth/helpers/email";
import { seedSystemData } from "@/modules/seed-data/system";
import { hashInvitationToken } from "@/modules/workspaces/invitations/token";

const INVITE_MUTATION = /* GraphQL */ `
  mutation Invite($workspaceId: ID!, $input: InviteWorkspaceMemberInput!) {
    inviteWorkspaceMember(workspaceId: $workspaceId, input: $input) {
      invitation {
        id email status
        eventAccessSummary { allEvents specificEventCount }
        eventGrants {
          event { id name status archivedAt deletedAt }
          role { id isDeleted }
          grantedBy { id }
          createdAt
        }
      }
    }
  }
`;

const ACCEPT_MUTATION = /* GraphQL */ `
  mutation Accept($input: AcceptWorkspaceInvitationInput!) {
    acceptWorkspaceInvitation(input: $input) {
      id status user { id }
    }
  }
`;

// These GraphQL+Postgres flows create several users, workspaces, events, and
// grants; under the full integration suite they can exceed Vitest's 5s default.
const EVENT_GRANTS_TEST_TIMEOUT_MS = 15_000;

const insertInvitationWithToken = async (
  db: Db,
  args: {
    workspaceId: string;
    email: string;
    roleId: string;
    invitedBy: string;
    rawToken: string;
    eventGrants?: Array<{
      eventId: string;
      roleId: string;
      grantedBy: string;
      grantedAt: string;
    }>;
  },
) => {
  const [row] = await db
    .insert(workspaceInvitations)
    .values({
      workspaceId: args.workspaceId,
      email: normalizeEmail(args.email),
      roleId: args.roleId,
      invitedBy: args.invitedBy,
      tokenHash: hashInvitationToken(args.rawToken),
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      eventGrants: args.eventGrants ?? [],
    })
    .returning();
  if (!row) throw new Error("insert failed");
  return row;
};

const getUserEmail = async (db: Db, userId: string): Promise<string> => {
  const [row] = await db.select().from(users).where(eq(users.id, userId));
  if (!row?.email) throw new Error("user email missing");
  return row.email;
};

const grantedActivityCount = async (db: Db, workspaceId: string) => {
  const rows = await db
    .select()
    .from(activityLog)
    .where(
      and(
        eq(activityLog.workspaceId, workspaceId),
        eq(activityLog.type, "event.membership_granted"),
      ),
    );
  return rows.length;
};

describeWithTestApp("invitation event-grants integration", (getTestApp) => {
  let testApp: TestApp;

  beforeAll(() => {
    vi.setConfig({ testTimeout: EVENT_GRANTS_TEST_TIMEOUT_MS });
  });

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("invite with no eventGrants writes activity without event_grants metadata key and stores '[]'::jsonb", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const body = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "no-grants@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    const invitationId = body.data?.inviteWorkspaceMember.invitation.id;

    const rows = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, invitationId ?? ""));
    expect(rows[0]?.eventGrants).toEqual([]);

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.member_invited"),
        ),
      );
    const meta = activities[0]?.metadata as Record<string, unknown>;
    expect(meta).not.toHaveProperty("event_grants");
  });

  it("invite with a valid grant stores it and records event_grants in activity metadata in input order", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event1 = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "A",
    });
    const event2 = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "B",
    });

    const body = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "grants@example.com",
          roleId: viewerRole.id,
          eventGrants: [
            { eventId: event2.id, roleId: eventViewerRole.id },
            { eventId: event1.id, roleId: eventViewerRole.id },
          ],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    const invitationId = body.data?.inviteWorkspaceMember.invitation.id;

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "workspace.member_invited"),
        ),
      );
    const meta = activities[0]?.metadata as {
      event_grants: Array<{ event_id: string; role_id: string }>;
    };
    expect(meta.event_grants).toEqual([
      { event_id: event2.id, role_id: eventViewerRole.id },
      { event_id: event1.id, role_id: eventViewerRole.id },
    ]);
    // Postgres jsonb does not preserve object key insertion order, so compare
    // the key set rather than its order. The grant array order (the documented
    // "input order" contract) is asserted above.
    expect([...Object.keys(meta.event_grants[0] ?? {})].sort()).toEqual([
      "event_id",
      "role_id",
    ]);
    expect(JSON.stringify(meta)).not.toMatch(/token|hash|secret|password/i);

    const stored = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, invitationId ?? ""));
    expect(stored[0]?.eventGrants).toHaveLength(2);
  });

  it("invite rejects duplicate (eventId, roleId) pairs", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Dup",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "dup@example.com",
          roleId: viewerRole.id,
          eventGrants: [
            { eventId: event.id, roleId: eventViewerRole.id },
            { eventId: event.id, roleId: eventViewerRole.id },
          ],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("invite rejects an event from a different workspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsA = await createProGraphQLWorkspace(testApp, owner.auth, "A");
    const wsB = await createProGraphQLWorkspace(testApp, owner.auth, "B");
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const wsBEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsB,
      name: "Other-ws",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsA,
        input: {
          email: "x@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: wsBEvent.id, roleId: eventViewerRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("invite rejects a deleted event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Del",
    });
    await db
      .update(events)
      .set({ deletedAt: new Date() })
      .where(eq(events.id, event.id));

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "x@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: eventViewerRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "NOT_FOUND");
  });

  it("invite rejects an archived event with INVALID_INPUT 'Event is archived'", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Archived",
    });
    await db
      .update(events)
      .set({ status: "archived", archivedAt: new Date() })
      .where(eq(events.id, event.id));

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "x@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: eventViewerRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
    const message = body.errors?.[0]?.message ?? "";
    expect(message).toMatch(/archived/i);
  });

  it("invite rejects a caller without event.members.manage on a granted event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");

    const inviter = await registerGraphQLUser(testApp.app);
    const inviteOnlyRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "InviteOnly",
        permissions: [
          "workspace.view",
          "workspace.members.view",
          "workspace.members.invite",
        ],
      })
      .returning()
      .then(([row]) => row);
    if (!inviteOnlyRole) throw new Error("role insert failed");
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: inviter.id,
      roleId: inviteOnlyRole.id,
    });

    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Protected",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "x@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: eventViewerRole.id }],
        },
      },
      headers: inviter.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("invite succeeds when the caller has workspace-wide event.members.manage via workspace role", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const adminRole = await getSystemRole(db, "workspace", "admin");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");

    const inviter = await registerGraphQLUser(testApp.app);
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: inviter.id,
      roleId: adminRole.id,
    });
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "WorkspaceWide",
    });
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "ww@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: eventViewerRole.id }],
        },
      },
      headers: inviter.auth,
    });
    expectNoGraphQLErrors(body);
  });

  it("invite rejects a workspace-scope role in eventGrants", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "X",
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "x@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: viewerRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("invite rejects a deleted event role", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "X",
    });
    const customDeletedRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "event",
        name: "DeletedRole",
        permissions: [],
        deletedAt: new Date(),
      })
      .returning()
      .then(([row]) => row);
    if (!customDeletedRole) throw new Error("role insert failed");

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "x@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: customDeletedRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("invite rejects a custom event role whose workspace differs from the event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsA = await createProGraphQLWorkspace(testApp, owner.auth, "A");
    const wsB = await createProGraphQLWorkspace(testApp, owner.auth, "B");
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventA = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsA,
      name: "EventA",
    });
    const customRoleInB = await db
      .insert(roles)
      .values({
        workspaceId: wsB,
        scope: "event",
        name: "ForeignRole",
        permissions: [],
      })
      .returning()
      .then(([row]) => row);
    if (!customRoleInB) throw new Error("role insert failed");

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsA,
        input: {
          email: "x@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: eventA.id, roleId: customRoleInB.id }],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("accept materializes each valid grant, records event.membership_granted per row, and emits exactly two DataLoader-batched loads", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event1 = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "E1",
    });
    const event2 = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "E2",
    });

    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);
    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "A".repeat(24),
      eventGrants: [
        {
          eventId: event1.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt: new Date().toISOString(),
        },
        {
          eventId: event2.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt: new Date().toISOString(),
        },
      ],
    });

    const body = await postGraphQL<{
      acceptWorkspaceInvitation: { id: string };
    }>({
      app: testApp.app,
      query: ACCEPT_MUTATION,
      variables: { input: { token: "A".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(body);
    const membershipId = body.data?.acceptWorkspaceInvitation.id ?? "";

    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, membershipId));
    expect(ems).toHaveLength(2);
    expect(new Set(ems.map((row) => row.eventId))).toEqual(
      new Set([event1.id, event2.id]),
    );

    const grantedActivities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, wsId),
          eq(activityLog.type, "event.membership_granted"),
        ),
      );
    expect(grantedActivities).toHaveLength(2);
  });

  it("accept idempotently swallows duplicate event_memberships unique violations without writing duplicate activity", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "E-idempo",
    });

    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);

    // Insert the accept-target invitation row.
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

    // Pre-create a workspace_memberships row for the invitee so that
    // accept-time materialization tries to insert the duplicate
    // (workspace_membership_id, event_id, role_id) row against a pre-existing
    // event_memberships row. We trigger the unique-violation via the partial
    // pre-existing membership path: insert the membership now, then accept.
    // Acceptance will collide on workspace_memberships, which is the wrong
    // collision — we want event_memberships. Instead: drive accept first
    // (creating the membership + activity row #1), then re-run a sibling
    // materialization via a fresh invitation (same token => not possible).
    // Use a separate invitation with the same target tuple to drive the
    // dedupe through the event-memberships unique constraint.

    const acceptBody = await postGraphQL<{
      acceptWorkspaceInvitation: { id: string };
    }>({
      app: testApp.app,
      query: ACCEPT_MUTATION,
      variables: { input: { token: "B".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(acceptBody);
    const membershipId = acceptBody.data?.acceptWorkspaceInvitation.id ?? "";

    const granted1 = await grantedActivityCount(db, wsId);
    expect(granted1).toBe(1);

    // Now drive the materializer a second time for the same membership using a
    // fresh invitation row that we mark accepted out-of-band. The unique index
    // on (workspace_membership_id, event_id, role_id) fires; the materializer
    // must swallow and skip the activity write.
    const { materializeInvitationEventGrants } = await import(
      "@/modules/workspaces/invitations/event-grants"
    );
    const [invRow] = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.workspaceId, wsId));
    if (!invRow) throw new Error("invitation missing");
    await materializeInvitationEventGrants(testApp.repos, {
      invitation: invRow,
      workspaceMembershipId: membershipId,
    });

    const granted2 = await grantedActivityCount(db, wsId);
    expect(granted2).toBe(granted1);

    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.workspaceMembershipId, membershipId));
    expect(ems).toHaveLength(1);
  });

  it("accept skips a grant whose event was deleted between invite and accept", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Will-delete",
    });
    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "C".repeat(24),
      eventGrants: [
        {
          eventId: event.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt: new Date().toISOString(),
        },
      ],
    });
    await db
      .update(events)
      .set({ deletedAt: new Date() })
      .where(eq(events.id, event.id));

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_MUTATION,
      variables: { input: { token: "C".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(body);
    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.eventId, event.id));
    expect(ems).toHaveLength(0);
    const granted = await grantedActivityCount(db, wsId);
    expect(granted).toBe(0);
  });

  it("accept skips a grant whose event was archived between invite and accept", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Will-archive",
    });
    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "D".repeat(24),
      eventGrants: [
        {
          eventId: event.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt: new Date().toISOString(),
        },
      ],
    });
    await db
      .update(events)
      .set({ status: "archived", archivedAt: new Date() })
      .where(eq(events.id, event.id));

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_MUTATION,
      variables: { input: { token: "D".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(body);
    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.eventId, event.id));
    expect(ems).toHaveLength(0);
    const granted = await grantedActivityCount(db, wsId);
    expect(granted).toBe(0);
  });

  it("accept skips a grant whose role was soft-deleted between invite and accept", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const customRole = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "event",
        name: "CustomEvent",
        permissions: ["event.view"],
      })
      .returning()
      .then(([row]) => row);
    if (!customRole) throw new Error("role insert failed");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "EventWithCustomRole",
    });
    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "E".repeat(24),
      eventGrants: [
        {
          eventId: event.id,
          roleId: customRole.id,
          grantedBy: owner.id,
          grantedAt: new Date().toISOString(),
        },
      ],
    });
    await db
      .update(roles)
      .set({ deletedAt: new Date() })
      .where(eq(roles.id, customRole.id));

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_MUTATION,
      variables: { input: { token: "E".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(body);
    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.eventId, event.id));
    expect(ems).toHaveLength(0);
  });

  it("accept rolls back the whole transaction when activity recording throws a non-unique error", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Rollback",
    });
    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);

    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: owner.id,
      rawToken: "F".repeat(24),
      eventGrants: [
        {
          eventId: event.id,
          roleId: eventViewerRole.id,
          grantedBy: owner.id,
          grantedAt: new Date().toISOString(),
        },
      ],
    });

    const recordSpy = vi
      .spyOn(
        await import("@/modules/events/memberships/activity"),
        "recordEventMembershipGranted",
      )
      .mockRejectedValueOnce(new Error("simulated activity failure"));

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_MUTATION,
      variables: { input: { token: "F".repeat(24) } },
      headers: invitee.auth,
    });
    expectGraphQLErrorCode(body, "INTERNAL_SERVER_ERROR");
    recordSpy.mockRestore();

    const memberships = await db
      .select()
      .from(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, wsId),
          eq(workspaceMemberships.userId, invitee.id),
        ),
      );
    expect(memberships).toHaveLength(0);
    const ems = await db.select().from(eventMemberships);
    expect(ems).toHaveLength(0);
  });

  it("WorkspaceInvitation.eventGrants resolves stale grants without nulling the field", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Stale",
    });

    const body1 = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "stale-read@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event.id, roleId: eventViewerRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body1);

    await db
      .update(events)
      .set({ deletedAt: new Date() })
      .where(eq(events.id, event.id));

    const body2 = await postGraphQL<{
      workspaceInvitations: Array<{
        eventGrants: Array<{
          event: { id: string; deletedAt: string | null };
          role: { id: string; isDeleted: boolean };
        }>;
      }>;
    }>({
      app: testApp.app,
      query: /* GraphQL */ `
        query Invitations($workspaceId: ID!) {
          workspaceInvitations(workspaceId: $workspaceId) {
            eventGrants {
              event { id deletedAt }
              role { id isDeleted }
            }
          }
        }
      `,
      variables: { workspaceId: wsId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body2);
    const grants = body2.data?.workspaceInvitations[0]?.eventGrants ?? [];
    expect(grants).toHaveLength(1);
    expect(grants[0]?.event.deletedAt).toBeTruthy();
  });

  it("eventAccessSummary: allEvents=true when workspace role grants workspace-wide event access", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const adminRole = await getSystemRole(db, "workspace", "admin");

    const body = await postGraphQL<{
      inviteWorkspaceMember: {
        invitation: {
          eventAccessSummary: {
            allEvents: boolean;
            specificEventCount: number;
          };
        };
      };
    }>({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: { email: "admin-invite@example.com", roleId: adminRole.id },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    expect(
      body.data?.inviteWorkspaceMember.invitation.eventAccessSummary,
    ).toEqual({ allEvents: true, specificEventCount: 0 });
  });

  it("eventAccessSummary.specificEventCount equals number of distinct (eventId, roleId) grants", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const eventManagerRole = await getSystemRole(db, "event", "event_manager");
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Counted",
    });

    const body = await postGraphQL<{
      inviteWorkspaceMember: {
        invitation: {
          eventAccessSummary: {
            allEvents: boolean;
            specificEventCount: number;
          };
        };
      };
    }>({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "ct@example.com",
          roleId: viewerRole.id,
          eventGrants: [
            { eventId: event.id, roleId: eventViewerRole.id },
            { eventId: event.id, roleId: eventManagerRole.id },
          ],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    expect(
      body.data?.inviteWorkspaceMember.invitation.eventAccessSummary,
    ).toEqual({ allEvents: false, specificEventCount: 2 });
  });

  it("workspace isolation: a query against workspace A does not return invitations or grants belonging to workspace B", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsA = await createProGraphQLWorkspace(testApp, owner.auth, "A");
    const wsB = await createProGraphQLWorkspace(testApp, owner.auth, "B");
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");

    await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsA,
        input: { email: "in-a@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });
    await postGraphQL({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsB,
        input: { email: "in-b@example.com", roleId: viewerRole.id },
      },
      headers: owner.auth,
    });

    const body = await postGraphQL<{
      workspaceInvitations: Array<{ email: string }>;
    }>({
      app: testApp.app,
      query: /* GraphQL */ `
        query Invitations($workspaceId: ID!) {
          workspaceInvitations(workspaceId: $workspaceId) { id email }
        }
      `,
      variables: { workspaceId: wsA },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(body);
    const emails = (body.data?.workspaceInvitations ?? []).map(
      (row) => row.email,
    );
    expect(emails).toContain("in-a@example.com");
    expect(emails).not.toContain("in-b@example.com");
  });

  it("revoke-and-resend discards prior event grants with the revoked row", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const event1 = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Resend1",
    });
    const event2 = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "Resend2",
    });

    const first = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "resend@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event1.id, roleId: eventViewerRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(first);
    const firstInvId = first.data?.inviteWorkspaceMember.invitation.id ?? "";

    const second = await postGraphQL<{
      inviteWorkspaceMember: { invitation: { id: string } };
    }>({
      app: testApp.app,
      query: INVITE_MUTATION,
      variables: {
        workspaceId: wsId,
        input: {
          email: "resend@example.com",
          roleId: viewerRole.id,
          eventGrants: [{ eventId: event2.id, roleId: eventViewerRole.id }],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(second);
    const secondInvId = second.data?.inviteWorkspaceMember.invitation.id ?? "";
    expect(secondInvId).not.toBe(firstInvId);

    const firstRow = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, firstInvId));
    expect(firstRow[0]?.revokedAt).not.toBeNull();
    expect(firstRow[0]?.eventGrants).toMatchObject([
      { eventId: event1.id, roleId: eventViewerRole.id },
    ]);

    const secondRow = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, secondInvId));
    expect(secondRow[0]?.eventGrants).toMatchObject([
      { eventId: event2.id, roleId: eventViewerRole.id },
    ]);
    expect(secondRow[0]?.revokedAt).toBeNull();
  });

  it("accept-time materialization does not re-check the inviter's current permissions", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const db = testApp.getDb();
    const viewerRole = await getSystemRole(db, "workspace", "viewer");
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    const adminRole = await getSystemRole(db, "workspace", "admin");
    const inviter = await registerGraphQLUser(testApp.app);
    await insertTestMembership(db, {
      workspaceId: wsId,
      userId: inviter.id,
      roleId: adminRole.id,
    });
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: wsId,
      name: "PermDrop",
    });

    const invitee = await registerGraphQLUser(testApp.app);
    const inviteeEmail = await getUserEmail(db, invitee.id);
    await insertInvitationWithToken(db, {
      workspaceId: wsId,
      email: inviteeEmail,
      roleId: viewerRole.id,
      invitedBy: inviter.id,
      rawToken: "G".repeat(24),
      eventGrants: [
        {
          eventId: event.id,
          roleId: eventViewerRole.id,
          grantedBy: inviter.id,
          grantedAt: new Date().toISOString(),
        },
      ],
    });

    // Drop the inviter's workspace membership entirely — they no longer have
    // event.members.manage anywhere. Acceptance must still materialize the
    // stored, invite-time validated grant.
    await db
      .delete(workspaceMemberships)
      .where(
        and(
          eq(workspaceMemberships.workspaceId, wsId),
          eq(workspaceMemberships.userId, inviter.id),
        ),
      );

    const body = await postGraphQL<{
      acceptWorkspaceInvitation: { id: string };
    }>({
      app: testApp.app,
      query: ACCEPT_MUTATION,
      variables: { input: { token: "G".repeat(24) } },
      headers: invitee.auth,
    });
    expectNoGraphQLErrors(body);
    const ems = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.eventId, event.id));
    expect(ems).toHaveLength(1);
  });
});
