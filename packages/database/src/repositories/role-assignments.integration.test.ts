import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { describeSeededRepository } from "../test/helpers/repository-db";
import {
  getSystemRole,
  insertTestMembership,
} from "../test/helpers/workspaces";

const keyFor = (workspaceId: string, roleId: string): string =>
  `${workspaceId}:${roleId}`;

describeSeededRepository("role assignment repository helpers", (ctx) => {
  it("counts active workspace memberships by workspace and role without cross-workspace leakage", async () => {
    const workspaceRole = await getSystemRole(ctx.db, "workspace", "owner");
    const [workspaceA, workspaceB] = await Promise.all([
      ctx.repos.workspaces.create({ name: "Workspace A", slug: "ws-a" }),
      ctx.repos.workspaces.create({ name: "Workspace B", slug: "ws-b" }),
    ]);
    const [userA, userB, removedUser] = await Promise.all([
      ctx.repos.users.create({ email: "a@example.com" }),
      ctx.repos.users.create({ email: "b@example.com" }),
      ctx.repos.users.create({ email: "removed@example.com" }),
    ]);

    await insertTestMembership(ctx.db, {
      workspaceId: workspaceA.id,
      userId: userA.id,
      roleId: workspaceRole.id,
    });
    await insertTestMembership(ctx.db, {
      workspaceId: workspaceB.id,
      userId: userB.id,
      roleId: workspaceRole.id,
    });
    await insertTestMembership(ctx.db, {
      workspaceId: workspaceA.id,
      userId: removedUser.id,
      roleId: workspaceRole.id,
      status: "removed",
      removedAt: new Date(),
    });

    const missingRoleId = randomUUID();
    const counts =
      await ctx.repos.workspaceMemberships.countByWorkspaceAndRoleKeys({
        keys: [
          { workspaceId: workspaceA.id, roleId: workspaceRole.id },
          { workspaceId: workspaceB.id, roleId: workspaceRole.id },
          { workspaceId: workspaceA.id, roleId: missingRoleId },
        ],
      });

    expect(counts.get(keyFor(workspaceA.id, workspaceRole.id))).toBe(1);
    expect(counts.get(keyFor(workspaceB.id, workspaceRole.id))).toBe(1);
    expect(counts.get(keyFor(workspaceA.id, missingRoleId))).toBe(0);
  });

  it("counts and lists only open invitations by workspace and role", async () => {
    const workspaceRole = await getSystemRole(ctx.db, "workspace", "viewer");
    const [workspaceA, workspaceB] = await Promise.all([
      ctx.repos.workspaces.create({ name: "Workspace A", slug: "ws-a" }),
      ctx.repos.workspaces.create({ name: "Workspace B", slug: "ws-b" }),
    ]);
    const inviter = await ctx.repos.users.create({
      email: "inviter@example.com",
    });
    const now = new Date("2026-05-16T12:00:00.000Z");

    await ctx.repos.workspaceInvitations.create({
      workspaceId: workspaceA.id,
      email: "open@example.com",
      roleId: workspaceRole.id,
      tokenHash: "a".repeat(24),
      invitedBy: inviter.id,
      expiresAt: new Date("2026-05-17T12:00:00.000Z"),
    });
    const accepted = await ctx.repos.workspaceInvitations.create({
      workspaceId: workspaceA.id,
      email: "accepted@example.com",
      roleId: workspaceRole.id,
      tokenHash: "b".repeat(24),
      invitedBy: inviter.id,
      expiresAt: new Date("2026-05-17T12:00:00.000Z"),
    });
    await ctx.repos.workspaceInvitations.markAccepted({
      id: accepted.id,
      acceptedAt: now,
      acceptedByUserId: inviter.id,
    });
    const revoked = await ctx.repos.workspaceInvitations.create({
      workspaceId: workspaceA.id,
      email: "revoked@example.com",
      roleId: workspaceRole.id,
      tokenHash: "c".repeat(24),
      invitedBy: inviter.id,
      expiresAt: new Date("2026-05-17T12:00:00.000Z"),
    });
    await ctx.repos.workspaceInvitations.markRevoked({
      id: revoked.id,
      revokedAt: now,
    });
    await ctx.repos.workspaceInvitations.create({
      workspaceId: workspaceA.id,
      email: "expired@example.com",
      roleId: workspaceRole.id,
      tokenHash: "d".repeat(24),
      invitedBy: inviter.id,
      expiresAt: new Date("2026-05-15T12:00:00.000Z"),
    });
    await ctx.repos.workspaceInvitations.create({
      workspaceId: workspaceB.id,
      email: "other@example.com",
      roleId: workspaceRole.id,
      tokenHash: "e".repeat(24),
      invitedBy: inviter.id,
      expiresAt: new Date("2026-05-17T12:00:00.000Z"),
    });

    const counts =
      await ctx.repos.workspaceInvitations.countOpenByWorkspaceAndRoleKeys({
        keys: [
          { workspaceId: workspaceA.id, roleId: workspaceRole.id },
          { workspaceId: workspaceB.id, roleId: workspaceRole.id },
        ],
        now,
      });
    const page =
      await ctx.repos.workspaceInvitations.listOpenByWorkspaceAndRole({
        workspaceId: workspaceA.id,
        roleId: workspaceRole.id,
        first: 10,
        after: null,
        now,
      });

    expect(counts.get(keyFor(workspaceA.id, workspaceRole.id))).toBe(1);
    expect(counts.get(keyFor(workspaceB.id, workspaceRole.id))).toBe(1);
    expect(page.totalCount).toBe(1);
    expect(page.rows.map((row) => row.email)).toEqual(["open@example.com"]);
  });

  it("counts event memberships by workspace and role without leaking system role assignments", async () => {
    const eventRole = await getSystemRole(ctx.db, "event", "event_manager");
    const workspaceRole = await getSystemRole(ctx.db, "workspace", "viewer");
    const [workspaceA, workspaceB] = await Promise.all([
      ctx.repos.workspaces.create({ name: "Workspace A", slug: "ws-a" }),
      ctx.repos.workspaces.create({ name: "Workspace B", slug: "ws-b" }),
    ]);
    const [userA, userB] = await Promise.all([
      ctx.repos.users.create({ email: "a@example.com" }),
      ctx.repos.users.create({ email: "b@example.com" }),
    ]);
    const [memberA, memberB] = await Promise.all([
      insertTestMembership(ctx.db, {
        workspaceId: workspaceA.id,
        userId: userA.id,
        roleId: workspaceRole.id,
      }),
      insertTestMembership(ctx.db, {
        workspaceId: workspaceB.id,
        userId: userB.id,
        roleId: workspaceRole.id,
      }),
    ]);
    const [eventA, eventB] = await Promise.all([
      ctx.repos.events.create({
        workspaceId: workspaceA.id,
        name: "Event A",
        slug: "event-a",
        timezone: "UTC",
      }),
      ctx.repos.events.create({
        workspaceId: workspaceB.id,
        name: "Event B",
        slug: "event-b",
        timezone: "UTC",
      }),
    ]);

    await ctx.repos.eventMemberships.create({
      workspaceId: workspaceA.id,
      eventId: eventA.id,
      workspaceMembershipId: memberA.id,
      roleId: eventRole.id,
    });
    await ctx.repos.eventMemberships.create({
      workspaceId: workspaceB.id,
      eventId: eventB.id,
      workspaceMembershipId: memberB.id,
      roleId: eventRole.id,
    });

    const counts = await ctx.repos.eventMemberships.countByWorkspaceAndRoleKeys(
      {
        keys: [
          { workspaceId: workspaceA.id, roleId: eventRole.id },
          { workspaceId: workspaceB.id, roleId: eventRole.id },
        ],
      },
    );
    const page = await ctx.repos.eventMemberships.listByWorkspaceAndRole({
      workspaceId: workspaceA.id,
      roleId: eventRole.id,
      first: 10,
      after: null,
    });

    expect(counts.get(keyFor(workspaceA.id, eventRole.id))).toBe(1);
    expect(counts.get(keyFor(workspaceB.id, eventRole.id))).toBe(1);
    expect(page.totalCount).toBe(1);
    expect(page.rows.map((row) => row.id)).toEqual([expect.any(String)]);
    expect(page.rows[0]?.workspaceId).toBe(workspaceA.id);
  });
});
