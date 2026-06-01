import type { Db } from "@runsheet/database";
import {
  activityLog,
  billingActionOutbox,
  emailOutbox,
  events,
  users,
  workspaceBilling,
  workspaceInvitations,
  workspaceMemberships,
  workspaces,
} from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  buildMinimalCreateEventInput,
  createActiveGraphQLEvent,
} from "@test/helpers/events";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { normalizeEmail } from "@/modules/auth/helpers/email";
import { seedSystemData } from "@/modules/seed-data/system";
import { hashInvitationToken } from "@/modules/workspaces/invitations/token";

const CREATE_WORKSPACE = /* GraphQL */ `
  mutation CW($input: CreateWorkspaceInput!) {
    createWorkspace(input: $input) { id slug }
  }
`;

const DEACTIVATE_WORKSPACE = /* GraphQL */ `
  mutation Deactivate($workspaceId: ID!, $input: DeactivateWorkspaceInput) {
    deactivateWorkspace(workspaceId: $workspaceId, input: $input) {
      workspace {
        id
        slug
        deactivatedAt
        deactivatedBy { id }
      }
    }
  }
`;

const RESTORE_WORKSPACE = /* GraphQL */ `
  mutation Restore($workspaceId: ID!) {
    restoreWorkspace(workspaceId: $workspaceId) {
      workspace {
        id
        deactivatedAt
        deactivatedBy { id }
      }
    }
  }
`;

const RESTORABLE_WORKSPACE = /* GraphQL */ `
  query Restorable($workspaceId: ID!) {
    restorableWorkspace(workspaceId: $workspaceId) {
      id
      deactivatedAt
      deactivatedBy { id }
    }
  }
`;

const WORKSPACE_BY_SLUG = /* GraphQL */ `
  query WorkspaceBySlug($slug: String!) {
    workspaceBySlug(slug: $slug) { id slug deactivatedAt }
  }
`;

const WORKSPACE_BY_ID = /* GraphQL */ `
  query WorkspaceById($id: ID!) {
    workspace(id: $id) { id slug deactivatedAt }
  }
`;

const UPDATE_WORKSPACE = /* GraphQL */ `
  mutation Update($workspaceId: ID!, $input: UpdateWorkspaceInput!) {
    updateWorkspace(workspaceId: $workspaceId, input: $input) { id }
  }
`;

const INVITE_WORKSPACE_MEMBER = /* GraphQL */ `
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

const LEAVE_WORKSPACE = /* GraphQL */ `
  mutation Leave($workspaceId: ID!) {
    leaveWorkspace(workspaceId: $workspaceId) { success }
  }
`;

const TRANSFER_OWNERSHIP = /* GraphQL */ `
  mutation Transfer(
    $workspaceId: ID!
    $targetMembershipId: ID!
    $demoteCallerToRoleId: ID!
  ) {
    transferWorkspaceOwnership(
      workspaceId: $workspaceId
      targetMembershipId: $targetMembershipId
      demoteCallerToRoleId: $demoteCallerToRoleId
    ) {
      workspace { id }
    }
  }
`;

const CREATE_EVENT = /* GraphQL */ `
  mutation CreateEvent($workspaceId: ID!, $input: CreateEventInput!) {
    createEvent(workspaceId: $workspaceId, input: $input) { id }
  }
`;

describeWithTestApp("workspace deactivation", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("allows an Owner to deactivate, preserves data, writes activity, and enqueues member emails", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const member = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Closed Co",
      slug: "closed-co",
    });
    const db = testApp.getDb();
    const viewer = await getSystemRole(db, "workspace", "viewer");
    await insertTestMembership(db, {
      workspaceId: workspace.id,
      userId: member.id,
      roleId: viewer.id,
    });
    const event = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: workspace.id,
    });

    const body = await postGraphQL<{
      deactivateWorkspace: {
        workspace: {
          id: string;
          deactivatedAt: string;
          deactivatedBy: { id: string } | null;
        };
      };
    }>({
      app: testApp.app,
      query: DEACTIVATE_WORKSPACE,
      variables: {
        workspaceId: workspace.id,
        input: { reason: "  closing this workspace for now  " },
      },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.deactivateWorkspace.workspace.id).toBe(workspace.id);
    expect(body.data?.deactivateWorkspace.workspace.deactivatedAt).toBeTruthy();
    expect(body.data?.deactivateWorkspace.workspace.deactivatedBy?.id).toBe(
      owner.id,
    );

    const [row] = await db
      .select()
      .from(workspaces)
      .where(eq(workspaces.id, workspace.id));
    expect(row?.deactivatedAt).toBeInstanceOf(Date);
    expect(row?.deactivatedBy).toBe(owner.id);

    const eventRows = await db
      .select()
      .from(events)
      .where(eq(events.id, event.id));
    expect(eventRows[0]?.status).toBe("active");

    const memberships = await db
      .select()
      .from(workspaceMemberships)
      .where(eq(workspaceMemberships.workspaceId, workspace.id));
    expect(memberships).toHaveLength(2);
    expect(new Set(memberships.map((membership) => membership.status))).toEqual(
      new Set(["active"]),
    );

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, workspace.id),
          eq(activityLog.type, "workspace.deactivated"),
        ),
      );
    expect(activities).toHaveLength(1);
    expect(activities[0]?.metadata).toEqual({});

    const emails = await db
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.templateKey, "system.workspace_deactivated.v1"));
    expect(emails).toHaveLength(1);
    expect(emails[0]?.recipientEmail).toBe(await getUserEmail(db, member.id));

    const billingActions = await db
      .select()
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.workspaceId, workspace.id));
    expect(billingActions).toHaveLength(0);
  });

  it("enqueues one billing cancellation action for an active paid workspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Paid Closed",
      slug: "paid-closed",
    });
    await setPaidSubscription(testApp, workspace.id, {
      subscriptionId: "sub_deactivation_one",
      cancelAtPeriodEnd: false,
    });

    await deactivate(testApp, owner.auth, workspace.id);

    const rows = await testApp
      .getDb()
      .select()
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.workspaceId, workspace.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actionType: "cancel_subscription_at_period_end",
      status: "pending",
      stripeSubscriptionId: "sub_deactivation_one",
      payload: {},
    });

    const secondBody = await postGraphQL({
      app: testApp.app,
      query: DEACTIVATE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(secondBody, "WORKSPACE_ALREADY_DEACTIVATED");

    const afterRetryRows = await testApp
      .getDb()
      .select()
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.workspaceId, workspace.id));
    expect(afterRetryRows).toHaveLength(1);
  });

  it("does not enqueue deactivation billing work when cancellation is already pending", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Already Canceling",
    });
    await setPaidSubscription(testApp, workspace.id, {
      subscriptionId: "sub_already_canceling",
      cancelAtPeriodEnd: true,
    });

    await deactivate(testApp, owner.auth, workspace.id);

    const rows = await testApp
      .getDb()
      .select()
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.workspaceId, workspace.id));
    expect(rows).toHaveLength(0);
  });

  it("rejects non-Owner and unauthenticated deactivation attempts", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const member = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Guarded",
    });
    const viewer = await getSystemRole(testApp.getDb(), "workspace", "viewer");
    await insertTestMembership(testApp.getDb(), {
      workspaceId: workspace.id,
      userId: member.id,
      roleId: viewer.id,
    });

    const memberBody = await postGraphQL({
      app: testApp.app,
      query: DEACTIVATE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: member.auth,
    });
    expectGraphQLErrorCode(memberBody, "FORBIDDEN");

    const anonBody = await postGraphQL({
      app: testApp.app,
      query: DEACTIVATE_WORKSPACE,
      variables: { workspaceId: workspace.id },
    });
    expectGraphQLErrorCode(anonBody, "UNAUTHENTICATED");
  });

  it("rejects normal workspace surfaces while deactivated and restores for the Owner", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const member = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Closed Surface",
      slug: "closed-surface",
    });
    const db = testApp.getDb();
    const viewer = await getSystemRole(db, "workspace", "viewer");
    const memberRow = await insertTestMembership(db, {
      workspaceId: workspace.id,
      userId: member.id,
      roleId: viewer.id,
    });
    const event = await createActiveGraphQLEvent(testApp.app, owner.auth, {
      workspaceId: workspace.id,
    });

    await deactivate(testApp, owner.auth, workspace.id);

    const workspaceRead = await postGraphQL<{
      workspaceBySlug: { id: string } | null;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_SLUG,
      variables: { slug: workspace.slug },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(workspaceRead);
    expect(workspaceRead.data?.workspaceBySlug).toBeNull();

    const workspaceByIdRead = await postGraphQL<{
      workspace: { id: string } | null;
    }>({
      app: testApp.app,
      query: WORKSPACE_BY_ID,
      variables: { id: workspace.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(workspaceByIdRead);
    expect(workspaceByIdRead.data?.workspace).toBeNull();

    const updateBody = await postGraphQL({
      app: testApp.app,
      query: UPDATE_WORKSPACE,
      variables: {
        workspaceId: workspace.id,
        input: { name: "Should not update" },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(updateBody, "NOT_FOUND");

    const inviteBody = await postGraphQL({
      app: testApp.app,
      query: INVITE_WORKSPACE_MEMBER,
      variables: {
        workspaceId: workspace.id,
        input: {
          email: "future-member@example.com",
          roleId: viewer.id,
          eventGrants: [],
        },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(inviteBody, "NOT_FOUND");

    const eventBody = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: workspace.id,
        input: buildMinimalCreateEventInput({ name: "Nope" }),
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(eventBody, "NOT_FOUND");

    const leaveBody = await postGraphQL({
      app: testApp.app,
      query: LEAVE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: member.auth,
    });
    expectGraphQLErrorCode(leaveBody, "NOT_FOUND");

    const transferBody = await postGraphQL({
      app: testApp.app,
      query: TRANSFER_OWNERSHIP,
      variables: {
        workspaceId: workspace.id,
        targetMembershipId: memberRow.id,
        demoteCallerToRoleId: viewer.id,
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(transferBody, "NOT_FOUND");

    const memberRestorable = await postGraphQL<{
      restorableWorkspace: { id: string } | null;
    }>({
      app: testApp.app,
      query: RESTORABLE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: member.auth,
    });
    expectNoGraphQLErrors(memberRestorable);
    expect(memberRestorable.data?.restorableWorkspace).toBeNull();

    const ownerRestorable = await postGraphQL<{
      restorableWorkspace: { id: string; deactivatedAt: string | null };
    }>({
      app: testApp.app,
      query: RESTORABLE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(ownerRestorable);
    expect(ownerRestorable.data?.restorableWorkspace?.id).toBe(workspace.id);
    expect(
      ownerRestorable.data?.restorableWorkspace?.deactivatedAt,
    ).toBeTruthy();

    const restoreAsMember = await postGraphQL({
      app: testApp.app,
      query: RESTORE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: member.auth,
    });
    expectGraphQLErrorCode(restoreAsMember, "FORBIDDEN");

    const restoreAsOwner = await postGraphQL<{
      restoreWorkspace: {
        workspace: { id: string; deactivatedAt: string | null };
      };
    }>({
      app: testApp.app,
      query: RESTORE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(restoreAsOwner);
    expect(restoreAsOwner.data?.restoreWorkspace.workspace.id).toBe(
      workspace.id,
    );
    expect(
      restoreAsOwner.data?.restoreWorkspace.workspace.deactivatedAt,
    ).toBeNull();

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, workspace.id),
          eq(activityLog.type, "workspace.restored"),
        ),
      );
    expect(activities).toHaveLength(1);
    expect(activities[0]?.metadata).toMatchObject({
      previously_deactivated_by: owner.id,
    });

    const eventRows = await db
      .select()
      .from(events)
      .where(eq(events.id, event.id));
    expect(eventRows[0]?.status).toBe("active");
  });

  it("rejects invitation accept on deactivated workspaces and revokes the invitation generically", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const invitee = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Invite Closed",
    });
    const db = testApp.getDb();
    const viewer = await getSystemRole(db, "workspace", "viewer");
    const rawToken = "workspace-closed-token-a";
    const invitation = await insertInvitationWithToken(db, {
      workspaceId: workspace.id,
      email: await getUserEmail(db, invitee.id),
      roleId: viewer.id,
      invitedBy: owner.id,
      rawToken,
    });

    await deactivate(testApp, owner.auth, workspace.id);

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_INVITATION,
      variables: { input: { token: rawToken } },
      headers: invitee.auth,
    });
    expectGraphQLErrorCode(body, "WORKSPACE_DEACTIVATED");

    const [revoked] = await db
      .select()
      .from(workspaceInvitations)
      .where(eq(workspaceInvitations.id, invitation.id));
    expect(revoked?.revokedAt).toBeInstanceOf(Date);

    const activities = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.workspaceId, workspace.id),
          eq(activityLog.type, "workspace.invitation_revoked"),
        ),
      );
    expect(
      activities.some(
        (row) => row.metadata?.reason === "workspace_deactivated",
      ),
    ).toBe(true);
  });

  it("keeps the slug reserved while deactivated", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Reserved Closed",
      slug: "reserved-closed",
    });

    await deactivate(testApp, owner.auth, workspace.id);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_WORKSPACE,
      variables: {
        input: { name: "Replacement", slug: workspace.slug },
      },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(body, "SLUG_TAKEN");
  });

  it("restores without reactivating billing or enqueueing billing actions", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspace = await createWorkspace(testApp, owner.auth, {
      name: "Restore Billing",
    });
    await setPaidSubscription(testApp, workspace.id, {
      subscriptionId: "sub_restore_canceling",
      cancelAtPeriodEnd: true,
    });

    await deactivate(testApp, owner.auth, workspace.id);
    await postGraphQL({
      app: testApp.app,
      query: RESTORE_WORKSPACE,
      variables: { workspaceId: workspace.id },
      headers: owner.auth,
    }).then(expectNoGraphQLErrors);

    const [billing] = await testApp
      .getDb()
      .select()
      .from(workspaceBilling)
      .where(eq(workspaceBilling.workspaceId, workspace.id));
    expect(billing?.stripeSubscriptionId).toBe("sub_restore_canceling");
    expect(billing?.cancelAtPeriodEnd).toBe(true);

    const actions = await testApp
      .getDb()
      .select()
      .from(billingActionOutbox)
      .where(eq(billingActionOutbox.workspaceId, workspace.id));
    expect(actions).toHaveLength(0);
  });
});

const createWorkspace = async (
  testApp: TestApp,
  auth: { cookie: string },
  input: { name: string; slug?: string },
): Promise<{ id: string; slug: string }> => {
  const body = await postGraphQL<{
    createWorkspace: { id: string; slug: string };
  }>({
    app: testApp.app,
    query: CREATE_WORKSPACE,
    variables: { input },
    headers: auth,
  });
  expectNoGraphQLErrors(body);
  const row = body.data?.createWorkspace;
  if (!row) throw new Error("createWorkspace failed");
  return row;
};

const deactivate = async (
  testApp: TestApp,
  auth: { cookie: string },
  workspaceId: string,
): Promise<void> => {
  const body = await postGraphQL({
    app: testApp.app,
    query: DEACTIVATE_WORKSPACE,
    variables: { workspaceId },
    headers: auth,
  });
  expectNoGraphQLErrors(body);
};

const setPaidSubscription = (
  testApp: TestApp,
  workspaceId: string,
  args: {
    subscriptionId: string;
    cancelAtPeriodEnd: boolean;
  },
) =>
  testApp.repos.workspaceBilling.syncStripeSubscription({
    workspaceId,
    stripeCustomerId: `cus_${args.subscriptionId}`,
    stripeSubscriptionId: args.subscriptionId,
    planKey: "pro",
    billingInterval: "monthly",
    subscriptionStatus: "active",
    currentPeriodEnd: new Date("2026-06-20T10:00:00.000Z"),
    cancelAtPeriodEnd: args.cancelAtPeriodEnd,
  });

const insertInvitationWithToken = async (
  db: Db,
  args: {
    workspaceId: string;
    email: string;
    roleId: string;
    invitedBy: string;
    rawToken: string;
  },
) => {
  const rows = await db
    .insert(workspaceInvitations)
    .values({
      workspaceId: args.workspaceId,
      email: normalizeEmail(args.email),
      roleId: args.roleId,
      invitedBy: args.invitedBy,
      tokenHash: hashInvitationToken(args.rawToken),
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      eventGrants: [],
    })
    .returning();
  const row = rows[0];
  if (!row) throw new Error("insertInvitationWithToken: no row returned");
  return row;
};

const getUserEmail = async (db: Db, userId: string): Promise<string> => {
  const rows = await db.select().from(users).where(eq(users.id, userId));
  const email = rows[0]?.email;
  if (!email) throw new Error("getUserEmail: missing user");
  return email;
};
