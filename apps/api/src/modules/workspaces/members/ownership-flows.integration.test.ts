import { randomUUID } from "node:crypto";
import type { Role, WorkspaceMembership } from "@runsheet/database";
import {
  eventMemberships,
  events,
  workspaceInvitations,
  workspaceMemberships,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import {
  expectNoSensitiveActivityMetadata,
  listActivityForWorkspace,
} from "@test/helpers/activity";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectGraphQLErrorDetailCode,
  expectNoGraphQLErrors,
  injectGraphQL,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

const LEAVE_WORKSPACE = /* GraphQL */ `
  mutation LeaveWorkspace($workspaceId: ID!) {
    leaveWorkspace(workspaceId: $workspaceId) { success }
  }
`;

const TRANSFER_WORKSPACE_OWNERSHIP = /* GraphQL */ `
  mutation TransferWorkspaceOwnership(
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
      previousOwner { id role { id key name } }
      newOwner { id role { id key name } }
    }
  }
`;

const ME_QUERY = /* GraphQL */ `
  query MeAfterLeave {
    me { id }
  }
`;

type RegisteredUser = Awaited<ReturnType<typeof registerGraphQLUser>>;

describeWithTestApp("workspace ownership flows", (getTestApp) => {
  let testApp: TestApp;
  let ownerRole: Role;
  let adminRole: Role;
  let viewerRole: Role;
  let eventManagerRole: Role;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());

    ownerRole = await getSystemRole(testApp.getDb(), "workspace", "owner");
    adminRole = await getSystemRole(testApp.getDb(), "workspace", "admin");
    viewerRole = await getSystemRole(testApp.getDb(), "workspace", "viewer");
    eventManagerRole = await getSystemRole(
      testApp.getDb(),
      "event",
      "event_manager",
    );
  });

  describe("leaveWorkspace", () => {
    it("requires authentication", async () => {
      const body = await postGraphQL({
        app: testApp.app,
        query: LEAVE_WORKSPACE,
        variables: { workspaceId: randomUUID() },
      });

      expectGraphQLErrorCode(body, "UNAUTHENTICATED");
    });

    it("rejects callers without an active workspace membership", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "No access",
      );
      const outsider = await registerGraphQLUser(testApp.app);

      const body = await postGraphQL({
        app: testApp.app,
        query: LEAVE_WORKSPACE,
        variables: { workspaceId },
        headers: outsider.auth,
      });

      expectGraphQLErrorCode(body, "FORBIDDEN");
      expect(body.errors?.[0]?.message).toBe("Not a member of this workspace");
    });

    it("allows a Viewer to leave and records member-left activity", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const viewer = await addMember({
        workspaceId,
        roleId: viewerRole.id,
      });

      const body = await postGraphQL<{ leaveWorkspace: { success: boolean } }>({
        app: testApp.app,
        query: LEAVE_WORKSPACE,
        variables: { workspaceId },
        headers: viewer.auth,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.leaveWorkspace.success).toBe(true);

      const membership = await findMembership(viewer.id, workspaceId);
      expect(membership?.status).toBe("removed");
      expect(membership?.removedAt).toBeInstanceOf(Date);

      const activities = await listActivityForWorkspace(testApp.getDb(), {
        workspaceId,
      });
      const memberLeft = activities.find(
        (activity) => activity.type === "workspace.member_left",
      );
      expect(memberLeft).toMatchObject({
        targetType: "workspace_member",
        targetId: membership?.id,
        summary: "Tester left the workspace",
        metadata: { cascaded_event_memberships: 0 },
      });
      expectNoSensitiveActivityMetadata(activities);
    });

    it("cascades event memberships and keeps the auth session usable", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const admin = await addMember({ workspaceId, roleId: adminRole.id });
      const adminMembership = await findMembership(admin.id, workspaceId);
      if (!adminMembership) throw new Error("Admin membership missing");

      const eventId = await createEvent(workspaceId);
      await testApp.getDb().insert(eventMemberships).values({
        workspaceId,
        eventId,
        workspaceMembershipId: adminMembership.id,
        roleId: eventManagerRole.id,
      });

      const { body, setCookie } = await injectGraphQL<{
        leaveWorkspace: { success: boolean };
      }>({
        app: testApp.app,
        query: LEAVE_WORKSPACE,
        variables: { workspaceId },
        headers: admin.auth,
      });

      expectNoGraphQLErrors(body);
      expect(setCookie).toHaveLength(0);

      const remainingEventMemberships = await testApp
        .getDb()
        .select()
        .from(eventMemberships)
        .where(eq(eventMemberships.workspaceMembershipId, adminMembership.id));
      expect(remainingEventMemberships).toHaveLength(0);

      const activities = await listActivityForWorkspace(testApp.getDb(), {
        workspaceId,
      });
      expect(
        activities.find((activity) => activity.type === "workspace.member_left")
          ?.metadata,
      ).toEqual({ cascaded_event_memberships: 1 });

      const me = await postGraphQL<{ me: { id: string } }>({
        app: testApp.app,
        query: ME_QUERY,
        headers: admin.auth,
      });
      expectNoGraphQLErrors(me);
      expect(me.data?.me.id).toBe(admin.id);
    });

    it("allows an Owner to leave when another active Owner remains", async () => {
      const firstOwner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        firstOwner.auth,
      );
      await addMember({ workspaceId, roleId: ownerRole.id });

      const body = await postGraphQL({
        app: testApp.app,
        query: LEAVE_WORKSPACE,
        variables: { workspaceId },
        headers: firstOwner.auth,
      });

      expectNoGraphQLErrors(body);
      expect(await countActiveOwners(workspaceId)).toBe(1);
    });

    it("rejects the sole active Owner leaving", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);

      const body = await postGraphQL({
        app: testApp.app,
        query: LEAVE_WORKSPACE,
        variables: { workspaceId },
        headers: owner.auth,
      });

      expectGraphQLErrorCode(body, "FORBIDDEN");
      expect(body.errors?.[0]?.message).toBe(
        "A workspace must always have at least one active Owner.",
      );
      expectGraphQLErrorDetailCode(body, "LAST_OWNER_PROTECTED");
    });
  });

  describe("transferWorkspaceOwnership", () => {
    it("requires authentication", async () => {
      const body = await postGraphQL({
        app: testApp.app,
        query: TRANSFER_WORKSPACE_OWNERSHIP,
        variables: transferVariables({
          workspaceId: randomUUID(),
          targetMembershipId: randomUUID(),
          demoteCallerToRoleId: randomUUID(),
        }),
      });

      expectGraphQLErrorCode(body, "UNAUTHENTICATED");
    });

    it("rejects an active non-Owner caller with FORBIDDEN", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const admin = await addMember({ workspaceId, roleId: adminRole.id });
      const target = await addMember({ workspaceId, roleId: viewerRole.id });
      const targetMembership = await findMembership(target.id, workspaceId);
      if (!targetMembership) throw new Error("Target membership missing");

      const body = await transfer({
        auth: admin.auth,
        workspaceId,
        targetMembershipId: targetMembership.id,
        demoteCallerToRoleId: adminRole.id,
      });

      expectGraphQLErrorCode(body, "FORBIDDEN");
      expect(body.errors?.[0]?.message).toBe(
        "Only Owner can manage Owner memberships",
      );
      expectGraphQLErrorDetailCode(body, "OWNER_TARGET_PROTECTED");
    });

    it("returns NOT_FOUND (enumeration safety) when caller has no active membership in workspaceId", async () => {
      const ownerA = await registerGraphQLUser(testApp.app);
      await createGraphQLWorkspace(testApp.app, ownerA.auth, "Workspace A");
      const ownerB = await registerGraphQLUser(testApp.app);
      const workspaceBId = await createGraphQLWorkspace(
        testApp.app,
        ownerB.auth,
        "Workspace B",
      );
      const targetB = await addMember({
        workspaceId: workspaceBId,
        roleId: viewerRole.id,
      });
      const targetBMembership = await findMembership(targetB.id, workspaceBId);
      if (!targetBMembership) throw new Error("Target membership missing");

      const body = await transfer({
        auth: ownerA.auth,
        workspaceId: workspaceBId,
        targetMembershipId: targetBMembership.id,
        demoteCallerToRoleId: adminRole.id,
      });

      // Per docs/specs/0014 §Decisions Applied (Cross-workspace IDs return
      // NOT_FOUND): the response must be indistinguishable from a missing
      // workspace UUID so an attacker iterating workspace ids cannot tell
      // "exists but not mine" from "no such workspace".
      expectGraphQLErrorCode(body, "NOT_FOUND");
      expect(body.errors?.[0]?.message).toBe("Workspace not found");
    });

    it("returns NOT_FOUND when the caller's membership in workspaceId is removed", async () => {
      const caller = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        caller.auth,
        "Removed caller",
      );
      await addMember({ workspaceId, roleId: ownerRole.id });
      const callerMembership = await findMembership(caller.id, workspaceId);
      if (!callerMembership) throw new Error("Caller membership missing");
      await testApp.repos.workspaceMemberships.markRemoved({
        id: callerMembership.id,
        removedAt: new Date(),
      });
      const target = await addMember({ workspaceId, roleId: viewerRole.id });
      const targetMembership = await findMembership(target.id, workspaceId);
      if (!targetMembership) throw new Error("Target membership missing");

      const body = await transfer({
        auth: caller.auth,
        workspaceId,
        targetMembershipId: targetMembership.id,
        demoteCallerToRoleId: adminRole.id,
      });

      // A removed membership must look identical to a never-was-a-member
      // probe: NOT_FOUND, never FORBIDDEN. See §Decisions Applied.
      expectGraphQLErrorCode(body, "NOT_FOUND");
      expect(body.errors?.[0]?.message).toBe("Workspace not found");
    });

    it("returns NOT_FOUND for missing, removed, cross-workspace, and invitation target ids", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const removed = await addMember({
        workspaceId,
        roleId: viewerRole.id,
        status: "removed",
        removedAt: new Date(),
      });
      const removedMembership = await findMembership(
        removed.id,
        workspaceId,
        "removed",
      );
      if (!removedMembership) throw new Error("Removed membership missing");

      const otherOwner = await registerGraphQLUser(testApp.app);
      const otherWorkspaceId = await createGraphQLWorkspace(
        testApp.app,
        otherOwner.auth,
      );
      const crossTarget = await addMember({
        workspaceId: otherWorkspaceId,
        roleId: viewerRole.id,
      });
      const crossTargetMembership = await findMembership(
        crossTarget.id,
        otherWorkspaceId,
      );
      if (!crossTargetMembership) throw new Error("Cross target missing");

      const invitationId = await createInvitation(workspaceId, owner.id);

      for (const targetMembershipId of [
        randomUUID(),
        removedMembership.id,
        crossTargetMembership.id,
        invitationId,
      ]) {
        const body = await transfer({
          auth: owner.auth,
          workspaceId,
          targetMembershipId,
          demoteCallerToRoleId: adminRole.id,
        });

        expectGraphQLErrorCode(body, "NOT_FOUND");
      }
    });

    it("rejects already-Owner and self targets as INVALID_INPUT", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const otherOwner = await addMember({
        workspaceId,
        roleId: ownerRole.id,
      });
      const otherOwnerMembership = await findMembership(
        otherOwner.id,
        workspaceId,
      );
      const callerMembership = await findMembership(owner.id, workspaceId);
      if (!otherOwnerMembership || !callerMembership) {
        throw new Error("Expected memberships missing");
      }

      const alreadyOwner = await transfer({
        auth: owner.auth,
        workspaceId,
        targetMembershipId: otherOwnerMembership.id,
        demoteCallerToRoleId: adminRole.id,
      });
      expectGraphQLErrorCode(alreadyOwner, "INVALID_INPUT");
      expect(alreadyOwner.errors?.[0]?.message).toBe(
        "Member is already the Owner.",
      );
      expectGraphQLErrorDetailCode(alreadyOwner, "TARGET_ALREADY_OWNER");

      const self = await transfer({
        auth: owner.auth,
        workspaceId,
        targetMembershipId: callerMembership.id,
        demoteCallerToRoleId: adminRole.id,
      });
      expectGraphQLErrorCode(self, "INVALID_INPUT");
      expect(self.errors?.[0]?.message).toBe(
        "Cannot transfer ownership to yourself.",
      );
      expectGraphQLErrorDetailCode(self, "SELF_TRANSFER_TARGET");
    });

    it("rejects invalid demotion roles with the documented classification", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const target = await addMember({ workspaceId, roleId: viewerRole.id });
      const targetMembership = await findMembership(target.id, workspaceId);
      if (!targetMembership) throw new Error("Target membership missing");
      const deletedRole = await testApp.repos.roles.createCustom({
        workspaceId,
        scope: "workspace",
        name: `Deleted ${randomUUID()}`,
        permissions: [],
      });
      await testApp.repos.roles.setDeletedAt(deletedRole.id, new Date());
      const otherOwner = await registerGraphQLUser(testApp.app);
      const otherWorkspaceId = await createGraphQLWorkspace(
        testApp.app,
        otherOwner.auth,
      );
      const crossWorkspaceRole = await testApp.repos.roles.createCustom({
        workspaceId: otherWorkspaceId,
        scope: "workspace",
        name: `Other ${randomUUID()}`,
        permissions: [],
      });

      const cases = [
        { roleId: randomUUID(), code: "NOT_FOUND" },
        { roleId: deletedRole.id, code: "NOT_FOUND" },
        { roleId: eventManagerRole.id, code: "INVALID_INPUT" },
        { roleId: ownerRole.id, code: "INVALID_INPUT" },
        { roleId: crossWorkspaceRole.id, code: "NOT_FOUND" },
      ];

      for (const testCase of cases) {
        const body = await transfer({
          auth: owner.auth,
          workspaceId,
          targetMembershipId: targetMembership.id,
          demoteCallerToRoleId: testCase.roleId,
        });

        expectGraphQLErrorCode(body, testCase.code);
      }
    });

    it("swaps roles and records the three documented activity rows", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const target = await addMember({ workspaceId, roleId: viewerRole.id });
      const callerMembership = await findMembership(owner.id, workspaceId);
      const targetMembership = await findMembership(target.id, workspaceId);
      if (!callerMembership || !targetMembership) {
        throw new Error("Expected memberships missing");
      }

      const body = await transfer<{
        transferWorkspaceOwnership: {
          workspace: { id: string };
          previousOwner: { id: string; role: { id: string; key: string } };
          newOwner: { id: string; role: { id: string; key: string } };
        };
      }>({
        auth: owner.auth,
        workspaceId,
        targetMembershipId: targetMembership.id,
        demoteCallerToRoleId: adminRole.id,
      });

      expectNoGraphQLErrors(body);
      expect(body.data?.transferWorkspaceOwnership.workspace.id).toBe(
        workspaceId,
      );
      expect(body.data?.transferWorkspaceOwnership.previousOwner).toMatchObject(
        {
          id: callerMembership.id,
          role: { id: adminRole.id, key: "admin" },
        },
      );
      expect(body.data?.transferWorkspaceOwnership.newOwner).toMatchObject({
        id: targetMembership.id,
        role: { id: ownerRole.id, key: "owner" },
      });

      const [refreshedCaller, refreshedTarget] = await Promise.all([
        findMembership(owner.id, workspaceId),
        findMembership(target.id, workspaceId),
      ]);
      expect(refreshedCaller?.roleId).toBe(adminRole.id);
      expect(refreshedTarget?.roleId).toBe(ownerRole.id);

      const activities = await listActivityForWorkspace(testApp.getDb(), {
        workspaceId,
      });
      const transferRows = activities.filter((activity) =>
        [
          "workspace.member_role_changed",
          "workspace.ownership_transferred",
        ].includes(activity.type),
      );
      expect(transferRows.map((activity) => activity.type)).toEqual([
        "workspace.member_role_changed",
        "workspace.member_role_changed",
        "workspace.ownership_transferred",
      ]);

      expect(transferRows[0]?.metadata).toEqual({
        role_id: { from: viewerRole.id, to: ownerRole.id },
      });
      expect(transferRows[1]?.metadata).toEqual({
        role_id: { from: ownerRole.id, to: adminRole.id },
      });
      expect(transferRows[2]).toMatchObject({
        targetType: "workspace",
        targetId: workspaceId,
        summary: "Tester transferred ownership to Tester and became Admin",
        metadata: {
          from_membership_id: callerMembership.id,
          to_membership_id: targetMembership.id,
          demoted_to_role_id: adminRole.id,
        },
      });
      // Postgres jsonb does not preserve object key insertion order, so compare
      // the key set rather than its order. Values are asserted above.
      expect([...Object.keys(transferRows[2]?.metadata ?? {})].sort()).toEqual(
        ["demoted_to_role_id", "from_membership_id", "to_membership_id"].sort(),
      );
      expectNoSensitiveActivityMetadata(transferRows);
    });

    it("returns NOT_FOUND for cross-workspace target and demotion-role ids", async () => {
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
      const validTarget = await addMember({
        workspaceId,
        roleId: viewerRole.id,
      });
      const validTargetMembership = await findMembership(
        validTarget.id,
        workspaceId,
      );
      const otherOwner = await registerGraphQLUser(testApp.app);
      const otherWorkspaceId = await createGraphQLWorkspace(
        testApp.app,
        otherOwner.auth,
      );
      const crossTarget = await addMember({
        workspaceId: otherWorkspaceId,
        roleId: viewerRole.id,
      });
      const crossTargetMembership = await findMembership(
        crossTarget.id,
        otherWorkspaceId,
      );
      const crossWorkspaceRole = await testApp.repos.roles.createCustom({
        workspaceId: otherWorkspaceId,
        scope: "workspace",
        name: `Cross ${randomUUID()}`,
        permissions: [],
      });
      if (!validTargetMembership || !crossTargetMembership) {
        throw new Error("Expected memberships missing");
      }

      const crossTargetBody = await transfer({
        auth: owner.auth,
        workspaceId,
        targetMembershipId: crossTargetMembership.id,
        demoteCallerToRoleId: adminRole.id,
      });
      expectGraphQLErrorCode(crossTargetBody, "NOT_FOUND");

      const crossRoleBody = await transfer({
        auth: owner.auth,
        workspaceId,
        targetMembershipId: validTargetMembership.id,
        demoteCallerToRoleId: crossWorkspaceRole.id,
      });
      expectGraphQLErrorCode(crossRoleBody, "NOT_FOUND");
    });
  });

  const addMember = async (args: {
    workspaceId: string;
    roleId: string;
    status?: WorkspaceMembership["status"];
    removedAt?: Date;
  }): Promise<RegisteredUser> => {
    const user = await registerGraphQLUser(testApp.app);
    const membership = {
      workspaceId: args.workspaceId,
      userId: user.id,
      roleId: args.roleId,
      ...(args.status ? { status: args.status } : {}),
      ...(args.removedAt ? { removedAt: args.removedAt } : {}),
    };
    await insertTestMembership(testApp.getDb(), membership);
    return user;
  };

  const findMembership = async (
    userId: string,
    workspaceId: string,
    status?: WorkspaceMembership["status"],
  ): Promise<WorkspaceMembership | null> => {
    const filters = [
      eq(workspaceMemberships.userId, userId),
      eq(workspaceMemberships.workspaceId, workspaceId),
    ];
    if (status) {
      filters.push(eq(workspaceMemberships.status, status));
    }
    const rows = await testApp
      .getDb()
      .select()
      .from(workspaceMemberships)
      .where(and(...filters))
      .orderBy(asc(workspaceMemberships.createdAt));
    return rows[0] ?? null;
  };

  const countActiveOwners = async (workspaceId: string): Promise<number> =>
    testApp.repos.workspaceMemberships.countActiveOwners({
      workspaceId,
      ownerRoleId: ownerRole.id,
    });

  const createEvent = async (workspaceId: string): Promise<string> => {
    const unique = randomUUID();
    const [event] = await testApp
      .getDb()
      .insert(events)
      .values({
        workspaceId,
        name: `Event ${unique}`,
        slug: `event-${unique}`,
        timezone: "Europe/Amsterdam",
        status: "draft",
      })
      .returning();
    if (!event) throw new Error("Event insert failed");
    return event.id;
  };

  const createInvitation = async (
    workspaceId: string,
    invitedBy: string,
  ): Promise<string> => {
    const [invitation] = await testApp
      .getDb()
      .insert(workspaceInvitations)
      .values({
        workspaceId,
        email: `invited-${randomUUID()}@example.com`,
        roleId: viewerRole.id,
        tokenHash: randomUUID().replaceAll("-", "").slice(0, 24),
        invitedBy,
        expiresAt: new Date("2026-06-01T00:00:00.000Z"),
      })
      .returning();
    if (!invitation) throw new Error("Invitation insert failed");
    return invitation.id;
  };

  const transfer = async <T = unknown>(args: {
    auth: AuthHeaders;
    workspaceId: string;
    targetMembershipId: string;
    demoteCallerToRoleId: string;
  }) =>
    postGraphQL<T>({
      app: testApp.app,
      query: TRANSFER_WORKSPACE_OWNERSHIP,
      variables: transferVariables(args),
      headers: args.auth,
    });
});

const transferVariables = (args: {
  workspaceId: string;
  targetMembershipId: string;
  demoteCallerToRoleId: string;
}) => ({
  workspaceId: args.workspaceId,
  targetMembershipId: args.targetMembershipId,
  demoteCallerToRoleId: args.demoteCallerToRoleId,
});
