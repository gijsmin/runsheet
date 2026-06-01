import type {
  Event,
  EventMembership,
  Repositories,
  Role,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import type { MembershipAccess } from "@/modules/workspaces/members/access";
import { resolveEventPermissions } from "../helpers/permissions";

type GrantableEventRole = Pick<
  Role,
  "id" | "scope" | "workspaceId" | "deletedAt" | "permissions"
>;

type EventForGrantability = Pick<Event, "id" | "workspaceId">;

const EVENT_MEMBER_MANAGEMENT = "event.members.manage";
const EVENT_SETTINGS_MANAGEMENT_KEYS = [
  "event.settings.manage",
  "event.update",
] as const;

/** True when every permission on the target event role is already held by the actor for that event. */
export const isEventRoleGrantable = (
  role: Pick<Role, "permissions">,
  actorEventPermissions: ReadonlySet<string>,
): boolean =>
  role.permissions.every((permission) => actorEventPermissions.has(permission));

/** Validates an event role's availability and workspace visibility for assignment to an event membership. */
export const assertEventRoleAssignableToEvent = (
  role: GrantableEventRole | null,
  event: EventForGrantability,
): GrantableEventRole => {
  if (!role || role.deletedAt !== null) {
    throw new ApiError("INVALID_INPUT", "Role is not available");
  }
  if (role.scope !== "event") {
    throw new ApiError("INVALID_INPUT", "Role scope is not event");
  }
  if (role.workspaceId !== null && role.workspaceId !== event.workspaceId) {
    throw new ApiError(
      "INVALID_INPUT",
      "Role belongs to a different workspace",
    );
  }
  return role;
};

/** Asserts that the caller may grant a role on the event without escalating beyond their effective event permissions. */
export const assertCallerCanGrantEventRole = async (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    eventId: string;
    role: Pick<Role, "permissions">;
  },
): Promise<void> => {
  const actorEventPermissions = await resolveEventPermissions(ctx, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
  });
  if (!isEventRoleGrantable(args.role, actorEventPermissions)) {
    throw new ApiError("FORBIDDEN", "Cannot grant permissions you do not hold");
  }
};

/** Lists assignable event roles for an event manager, filtered by role scope, workspace, deletion, and subset grantability. */
export const listGrantableEventRoles = async (
  ctx: GraphQLContext,
  args: { workspaceId: string; eventId: string },
): Promise<Role[]> => {
  const actorEventPermissions = await resolveEventPermissions(ctx, args);
  const roles = await ctx.repos.roles.listVisibleToWorkspace({
    workspaceId: args.workspaceId,
    scope: "event",
    includeDeleted: false,
  });
  return roles.filter((role) =>
    isEventRoleGrantable(role, actorEventPermissions),
  );
};

/** Denies self-revocation when removing the row would drop the actor's final effective management ability. */
export const assertEventMembershipRevokeDoesNotSelfLockout = async (
  repos: Repositories,
  args: {
    access: MembershipAccess;
    eventId: string;
    removingMembership: EventMembership;
  },
): Promise<void> => {
  if (
    args.removingMembership.workspaceMembershipId !== args.access.membership.id
  ) {
    return;
  }

  const memberships = await repos.eventMemberships.listByFilter({
    workspaceId: args.access.membership.workspaceId,
    workspaceMembershipId: args.access.membership.id,
    eventId: args.eventId,
  });
  const roleIds = [
    ...new Set(memberships.map((membership) => membership.roleId)),
  ];
  const roles =
    roleIds.length > 0 ? await repos.roles.findByIds({ ids: roleIds }) : [];
  const rolesById = new Map(roles.map((role) => [role.id, role]));

  const before = buildEffectivePermissionSet({
    workspacePermissions: args.access.permissionKeys,
    memberships,
    rolesById,
  });
  const after = buildEffectivePermissionSet({
    workspacePermissions: args.access.permissionKeys,
    memberships: memberships.filter(
      (membership) => membership.id !== args.removingMembership.id,
    ),
    rolesById,
  });

  const losesMembersManage =
    before.has(EVENT_MEMBER_MANAGEMENT) && !after.has(EVENT_MEMBER_MANAGEMENT);
  const losesSettingsManage =
    hasSettingsManagement(before) && !hasSettingsManagement(after);

  if (losesMembersManage || losesSettingsManage) {
    throw new ApiError(
      "FORBIDDEN",
      "Cannot remove your own last event management access",
    );
  }
};

const buildEffectivePermissionSet = (args: {
  workspacePermissions: ReadonlySet<string>;
  memberships: readonly EventMembership[];
  rolesById: ReadonlyMap<string, Pick<Role, "deletedAt" | "permissions">>;
}): Set<string> => {
  const permissions = new Set(args.workspacePermissions);
  for (const membership of args.memberships) {
    const role = args.rolesById.get(membership.roleId);
    if (!role || role.deletedAt !== null) continue;
    for (const permission of role.permissions) permissions.add(permission);
  }
  return permissions;
};

const hasSettingsManagement = (permissions: ReadonlySet<string>): boolean =>
  EVENT_SETTINGS_MANAGEMENT_KEYS.every((permission) =>
    permissions.has(permission),
  );
