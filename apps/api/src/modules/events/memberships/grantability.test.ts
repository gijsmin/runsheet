import type { EventMembership, Role } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import type { MembershipAccess } from "@/modules/workspaces/members/access";
import {
  assertEventMembershipRevokeDoesNotSelfLockout,
  assertEventRoleAssignableToEvent,
  isEventRoleGrantable,
} from "./grantability";

const WORKSPACE_ID = "00000000-0000-4000-8000-000000000001";
const EVENT_ID = "00000000-0000-4000-8000-000000000002";
const MEMBERSHIP_ID = "00000000-0000-4000-8000-000000000003";
const REMOVING_ID = "00000000-0000-4000-8000-000000000004";
const ROLE_ID = "00000000-0000-4000-8000-000000000005";
const OTHER_ROLE_ID = "00000000-0000-4000-8000-000000000006";

describe("event membership grantability", () => {
  it("accepts event roles whose permissions are a subset of actor event permissions", () => {
    expect(
      isEventRoleGrantable(
        role({ permissions: ["event.view"] }),
        new Set(["event.view", "event.members.manage"]),
      ),
    ).toBe(true);
  });

  it("rejects event roles with permissions the actor does not hold", () => {
    expect(
      isEventRoleGrantable(
        role({ permissions: ["event.view", "event.update"] }),
        new Set(["event.view", "event.members.manage"]),
      ),
    ).toBe(false);
  });

  it("rejects unavailable or cross-scope roles before assignment", () => {
    expect(() =>
      assertEventRoleAssignableToEvent(role({ scope: "workspace" }), {
        id: EVENT_ID,
        workspaceId: WORKSPACE_ID,
      }),
    ).toThrowError(ApiError);
  });
});

describe("assertEventMembershipRevokeDoesNotSelfLockout", () => {
  it("denies removing the actor's final event membership-management access", async () => {
    const repos = reposForSelfLockout({
      memberships: [membership({ roleId: ROLE_ID })],
      roles: [role({ id: ROLE_ID, permissions: ["event.members.manage"] })],
    });

    await expect(
      assertEventMembershipRevokeDoesNotSelfLockout(repos, {
        access: access([]),
        eventId: EVENT_ID,
        removingMembership: membership({ roleId: ROLE_ID }),
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows self-removal when another event membership preserves management access", async () => {
    const repos = reposForSelfLockout({
      memberships: [
        membership({ roleId: ROLE_ID }),
        membership({
          id: "00000000-0000-4000-8000-000000000007",
          roleId: OTHER_ROLE_ID,
        }),
      ],
      roles: [
        role({ id: ROLE_ID, permissions: ["event.members.manage"] }),
        role({ id: OTHER_ROLE_ID, permissions: ["event.members.manage"] }),
      ],
    });

    await expect(
      assertEventMembershipRevokeDoesNotSelfLockout(repos, {
        access: access([]),
        eventId: EVENT_ID,
        removingMembership: membership({ roleId: ROLE_ID }),
      }),
    ).resolves.toBeUndefined();
  });

  it("allows self-removal when workspace permissions preserve settings management", async () => {
    const repos = reposForSelfLockout({
      memberships: [
        membership({
          roleId: ROLE_ID,
        }),
      ],
      roles: [
        role({
          id: ROLE_ID,
          permissions: ["event.update", "event.settings.manage"],
        }),
      ],
    });

    await expect(
      assertEventMembershipRevokeDoesNotSelfLockout(repos, {
        access: access(["event.update", "event.settings.manage"]),
        eventId: EVENT_ID,
        removingMembership: membership({ roleId: ROLE_ID }),
      }),
    ).resolves.toBeUndefined();
  });
});

const role = (overrides: Partial<Role> = {}): Role =>
  ({
    id: ROLE_ID,
    workspaceId: null,
    scope: "event",
    key: "event-manager",
    name: "Event Manager",
    description: null,
    permissions: [],
    isSystem: true,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as Role;

const membership = (
  overrides: Partial<EventMembership> = {},
): EventMembership =>
  ({
    id: REMOVING_ID,
    workspaceId: WORKSPACE_ID,
    workspaceMembershipId: MEMBERSHIP_ID,
    eventId: EVENT_ID,
    roleId: ROLE_ID,
    createdBy: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as EventMembership;

const access = (permissionKeys: string[]): MembershipAccess =>
  ({
    membership: {
      id: MEMBERSHIP_ID,
      workspaceId: WORKSPACE_ID,
      userId: "00000000-0000-4000-8000-000000000008",
      roleId: "00000000-0000-4000-8000-000000000009",
      status: "active",
      invitedBy: null,
      joinedAt: new Date(),
      removedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    role: role({ scope: "workspace", permissions: permissionKeys }),
    permissionKeys: new Set(permissionKeys),
  }) as MembershipAccess;

const reposForSelfLockout = (args: {
  memberships: EventMembership[];
  roles: Role[];
}) =>
  ({
    eventMemberships: {
      listByFilter: vi.fn(async () => args.memberships),
    },
    roles: {
      findByIds: vi.fn(async () => args.roles),
    },
  }) as never;
