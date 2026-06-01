import type { Db } from "@runsheet/database";
import { events, users, workspaceMemberships } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { markWorkspacePro } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  buildMinimalCreateEventInput,
  createGraphQLEvent,
  createGraphQLEventDate,
} from "@test/helpers/events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";
import { hashInvitationToken } from "@/modules/workspaces/invitations/token";

const CREATE_EVENT = /* GraphQL */ `
  mutation CreateEvent($workspaceId: ID!, $input: CreateEventInput!) {
    createEvent(workspaceId: $workspaceId, input: $input) { id status }
  }
`;

const UPDATE_EVENT = /* GraphQL */ `
  mutation UpdateEvent($eventId: ID!, $input: UpdateEventInput!) {
    updateEvent(eventId: $eventId, input: $input) { id name }
  }
`;

const ACTIVATE_EVENT = /* GraphQL */ `
  mutation ActivateEvent($eventId: ID!) {
    activateEvent(eventId: $eventId) { id status }
  }
`;

const ARCHIVE_EVENT = /* GraphQL */ `
  mutation ArchiveEvent($eventId: ID!) {
    archiveEvent(eventId: $eventId) { id status }
  }
`;

const RESTORE_EVENT = /* GraphQL */ `
  mutation RestoreEvent($eventId: ID!) {
    restoreEvent(eventId: $eventId) { id status }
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

const REMOVE_MEMBER = /* GraphQL */ `
  mutation RemoveMember($memberId: ID!) {
    removeWorkspaceMember(memberId: $memberId) { id status }
  }
`;

const LEAVE_WORKSPACE = /* GraphQL */ `
  mutation LeaveWorkspace($workspaceId: ID!) {
    leaveWorkspace(workspaceId: $workspaceId) { success }
  }
`;

const PLAN_DOWNGRADE_OVERRUN = /* GraphQL */ `
  query PlanDowngradeOverrun($workspaceId: ID!, $targetPlanKey: PlanKey!) {
    planDowngradeOverrun(
      workspaceId: $workspaceId
      targetPlanKey: $targetPlanKey
    ) {
      workspaceId
      targetPlanKey
      violations { resource current targetLimit }
    }
  }
`;

type PlanLimitErrorExtensions = {
  code?: string;
  details?: {
    resource?: string;
    current?: number;
    limit?: number;
  };
};

describeWithTestApp("plan limit enforcement", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("rejects inviteWorkspaceMember when a Free workspace is at the user limit", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const invitee = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );

    const body = await postGraphQL({
      app: testApp.app,
      query: INVITE_MEMBER,
      variables: {
        workspaceId,
        input: {
          email: await fetchUserEmail(testApp.getDb(), invitee.id),
          roleId: viewerRole.id,
        },
      },
      headers: owner.auth,
    });

    expectPlanLimitError(body, {
      resource: "workspace_users",
      current: 1,
      limit: 1,
    });
  });

  it("rejects acceptWorkspaceInvitation when the workspace is at the user limit", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const invitee = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );
    // Raw invitation tokens must match the public 24-char base64url shape.
    const token = "plan-limit-accept-token0";
    await testApp.repos.workspaceInvitations.create({
      workspaceId,
      email: await fetchUserEmail(testApp.getDb(), invitee.id),
      roleId: viewerRole.id,
      invitedBy: owner.id,
      tokenHash: hashInvitationToken(token),
      expiresAt: new Date(Date.now() + 86_400_000),
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: ACCEPT_INVITATION,
      variables: { input: { token } },
      headers: invitee.auth,
    });

    expectPlanLimitError(body, {
      resource: "workspace_users",
      current: 1,
      limit: 1,
    });
  });

  it("allows exactly one concurrent invitation acceptance when one paid seat remains", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    await markWorkspacePro(testApp, workspaceId);
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );

    for (let i = 0; i < 8; i += 1) {
      const user = await registerGraphQLUser(testApp.app);
      await insertTestMembership(testApp.getDb(), {
        workspaceId,
        userId: user.id,
        roleId: viewerRole.id,
      });
    }

    const firstInvitee = await registerGraphQLUser(testApp.app);
    const secondInvitee = await registerGraphQLUser(testApp.app);
    // Raw invitation tokens must match the public 24-char base64url shape.
    const firstToken = "seat-race-one00000000000";
    const secondToken = "seat-race-two00000000000";
    await createInvitation(testApp, {
      workspaceId,
      ownerUserId: owner.id,
      inviteeUserId: firstInvitee.id,
      roleId: viewerRole.id,
      token: firstToken,
    });
    await createInvitation(testApp, {
      workspaceId,
      ownerUserId: owner.id,
      inviteeUserId: secondInvitee.id,
      roleId: viewerRole.id,
      token: secondToken,
    });

    const [first, second] = await Promise.all([
      postGraphQL({
        app: testApp.app,
        query: ACCEPT_INVITATION,
        variables: { input: { token: firstToken } },
        headers: firstInvitee.auth,
      }),
      postGraphQL({
        app: testApp.app,
        query: ACCEPT_INVITATION,
        variables: { input: { token: secondToken } },
        headers: secondInvitee.auth,
      }),
    ]);

    const successes = [first, second].filter((body) => !body.errors);
    const failures = [first, second].filter((body) => body.errors);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expectGraphQLErrorCode(failures[0]!, "PLAN_LIMIT_EXCEEDED");
    await expectActiveMembershipCount(testApp, workspaceId, 10);
  });

  it("recomputes overLimit after removeWorkspaceMember and leaveWorkspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );
    const removableUser = await registerGraphQLUser(testApp.app);
    const removable = await insertTestMembership(testApp.getDb(), {
      workspaceId,
      userId: removableUser.id,
      roleId: viewerRole.id,
    });
    await testApp.repos.workspaceBilling.setOverLimit({
      workspaceId,
      overLimit: true,
    });

    const removeBody = await postGraphQL({
      app: testApp.app,
      query: REMOVE_MEMBER,
      variables: { memberId: removable.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(removeBody);
    await expectOverLimit(testApp, workspaceId, false);

    const leavingUser = await registerGraphQLUser(testApp.app);
    await insertTestMembership(testApp.getDb(), {
      workspaceId,
      userId: leavingUser.id,
      roleId: viewerRole.id,
    });
    await testApp.repos.workspaceBilling.setOverLimit({
      workspaceId,
      overLimit: true,
    });

    const leaveBody = await postGraphQL({
      app: testApp.app,
      query: LEAVE_WORKSPACE,
      variables: { workspaceId },
      headers: leavingUser.auth,
    });
    expectNoGraphQLErrors(leaveBody);
    await expectOverLimit(testApp, workspaceId, false);
  });

  it("enforces the Free active-event limit on createEvent", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    await createDraftEvent(testApp, owner.auth, workspaceId, "Allowed");

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId,
        input: buildMinimalCreateEventInput({ name: "Rejected" }),
      },
      headers: owner.auth,
    });

    expectPlanLimitError(body, {
      resource: "active_events",
      current: 1,
      limit: 1,
    });
  });

  it("allows createEvent after archiving the only Free event", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const firstEventId = await createActiveEvent(
      testApp,
      owner.auth,
      workspaceId,
      "Archived",
    );

    const archiveBody = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId: firstEventId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archiveBody);

    const secondBody = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId,
        input: buildMinimalCreateEventInput({ name: "Replacement" }),
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(secondBody);
  });

  it("rejects restoreEvent when restoring would exceed the Free event limit", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const archivedEventId = await createActiveEvent(
      testApp,
      owner.auth,
      workspaceId,
      "Archived",
    );
    await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId: archivedEventId },
      headers: owner.auth,
    });
    await createDraftEvent(testApp, owner.auth, workspaceId, "Current");

    const body = await postGraphQL({
      app: testApp.app,
      query: RESTORE_EVENT,
      variables: { eventId: archivedEventId },
      headers: owner.auth,
    });

    expectPlanLimitError(body, {
      resource: "active_events",
      current: 1,
      limit: 1,
    });
  });

  it("allows exactly one concurrent createEvent on a Free workspace", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const makeCreate = (name: string) =>
      postGraphQL({
        app: testApp.app,
        query: CREATE_EVENT,
        variables: {
          workspaceId,
          input: buildMinimalCreateEventInput({ name }),
        },
        headers: owner.auth,
      });

    const [first, second] = await Promise.all([
      makeCreate("Race One"),
      makeCreate("Race Two"),
    ]);

    const successes = [first, second].filter((body) => !body.errors);
    const failures = [first, second].filter((body) => body.errors);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expectGraphQLErrorCode(failures[0]!, "PLAN_LIMIT_EXCEEDED");
    const rows = await testApp
      .getDb()
      .select()
      .from(events)
      .where(
        and(eq(events.workspaceId, workspaceId), eq(events.status, "active")),
      );
    expect(rows).toHaveLength(1);
  });

  it("archiveEvent clears overLimit when usage returns under limit", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const eventId = await createActiveEvent(
      testApp,
      owner.auth,
      workspaceId,
      "To archive",
    );
    await testApp.repos.workspaceBilling.setOverLimit({
      workspaceId,
      overLimit: true,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    await expectOverLimit(testApp, workspaceId, false);
  });

  it("does not gate updateEvent, activateEvent, or archiveEvent when a workspace is over limit", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const { id: eventId } = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Operational",
    });
    await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId,
      startsAt: new Date(Date.now() + 60 * 60_000),
      endsAt: new Date(Date.now() + 120 * 60_000),
      isShowDay: true,
    });
    await testApp.repos.workspaceBilling.setOverLimit({
      workspaceId,
      overLimit: true,
    });

    const updateBody = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { name: "Operational updated" } },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(updateBody);

    const activateBody = await postGraphQL({
      app: testApp.app,
      query: ACTIVATE_EVENT,
      variables: { eventId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(activateBody);

    const archiveBody = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archiveBody);
  });

  it("returns server-side downgrade overruns and requires change-plan permission", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    await markWorkspacePro(testApp, workspaceId);
    await createDraftEvent(testApp, owner.auth, workspaceId, "One");
    await createDraftEvent(testApp, owner.auth, workspaceId, "Two");
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );
    const viewer = await registerGraphQLUser(testApp.app);
    await insertTestMembership(testApp.getDb(), {
      workspaceId,
      userId: viewer.id,
      roleId: viewerRole.id,
    });

    const body = await postGraphQL<{
      planDowngradeOverrun: {
        workspaceId: string;
        targetPlanKey: string;
        violations: Array<{
          resource: string;
          current: number;
          targetLimit: number;
        }>;
      };
    }>({
      app: testApp.app,
      query: PLAN_DOWNGRADE_OVERRUN,
      variables: { workspaceId, targetPlanKey: "FREE" },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.planDowngradeOverrun).toEqual({
      workspaceId,
      targetPlanKey: "FREE",
      violations: [
        { resource: "active_events", current: 2, targetLimit: 1 },
        { resource: "workspace_users", current: 2, targetLimit: 1 },
      ],
    });

    const forbidden = await postGraphQL({
      app: testApp.app,
      query: PLAN_DOWNGRADE_OVERRUN,
      variables: { workspaceId, targetPlanKey: "FREE" },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(forbidden, "FORBIDDEN");
  });
});

async function createDraftEvent(
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
  name: string,
): Promise<string> {
  const body = await postGraphQL<{ createEvent: { id: string } }>({
    app: testApp.app,
    query: CREATE_EVENT,
    variables: {
      workspaceId,
      input: buildMinimalCreateEventInput({ name }),
    },
    headers: auth,
  });
  expectNoGraphQLErrors(body);
  const id = body.data?.createEvent.id;
  if (!id) throw new Error("createDraftEvent failed");
  return id;
}

/** Creates an active event. Archive/restore tests must start here. */
async function createActiveEvent(
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
  name: string,
): Promise<string> {
  return createDraftEvent(testApp, auth, workspaceId, name);
}

async function createInvitation(
  testApp: TestApp,
  args: {
    workspaceId: string;
    ownerUserId: string;
    inviteeUserId: string;
    roleId: string;
    token: string;
  },
): Promise<void> {
  await testApp.repos.workspaceInvitations.create({
    workspaceId: args.workspaceId,
    email: await fetchUserEmail(testApp.getDb(), args.inviteeUserId),
    roleId: args.roleId,
    invitedBy: args.ownerUserId,
    tokenHash: hashInvitationToken(args.token),
    expiresAt: new Date(Date.now() + 86_400_000),
  });
}

async function fetchUserEmail(db: Db, userId: string): Promise<string> {
  const rows = await db.select().from(users).where(eq(users.id, userId));
  const email = rows[0]?.email;
  if (!email) throw new Error(`fetchUserEmail: missing user ${userId}`);
  return email;
}

async function expectOverLimit(
  testApp: TestApp,
  workspaceId: string,
  expected: boolean,
): Promise<void> {
  const billing =
    await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId);
  expect(billing?.overLimit).toBe(expected);
}

async function expectActiveMembershipCount(
  testApp: TestApp,
  workspaceId: string,
  expected: number,
): Promise<void> {
  const rows = await testApp
    .getDb()
    .select()
    .from(workspaceMemberships)
    .where(
      and(
        eq(workspaceMemberships.workspaceId, workspaceId),
        eq(workspaceMemberships.status, "active"),
      ),
    );
  expect(rows).toHaveLength(expected);
}

function expectPlanLimitError(
  body: { errors?: Array<{ extensions?: unknown }> },
  expected: { resource: string; current: number; limit: number },
): void {
  const extensions = body.errors?.[0]?.extensions as
    | PlanLimitErrorExtensions
    | undefined;
  expect(extensions?.code).toBe("PLAN_LIMIT_EXCEEDED");
  expect(extensions?.details).toMatchObject(expected);
}
