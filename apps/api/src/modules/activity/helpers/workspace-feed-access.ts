import type { Repositories } from "@runsheet/database";
import type { MembershipAccess } from "@/modules/workspaces/members/access";

export type WorkspaceActivityEventScope = {
  includeAllWorkspaceEvents: boolean;
  accessibleEventIds: string[];
};

export type EventActivityMembershipPermission = {
  eventId: string;
  roleId: string;
  roleDeletedAt: Date | null;
  rolePermissions: readonly string[];
};

const EVENT_ACTIVITY_VIEW_PERMISSION = "event.activity.view";

/** Computes which event-scoped activity rows are visible to a workspace member. */
export const resolveWorkspaceActivityEventScope = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    access: MembershipAccess;
  },
): Promise<WorkspaceActivityEventScope> => {
  if (args.access.permissionKeys.has(EVENT_ACTIVITY_VIEW_PERMISSION)) {
    return { includeAllWorkspaceEvents: true, accessibleEventIds: [] };
  }

  const eventMemberships = await repos.eventMemberships.listByFilter({
    workspaceId: args.workspaceId,
    workspaceMembershipId: args.access.membership.id,
  });
  if (eventMemberships.length === 0) {
    return { includeAllWorkspaceEvents: false, accessibleEventIds: [] };
  }

  const roles = await repos.roles.findByIds({
    ids: [...new Set(eventMemberships.map((row) => row.roleId))],
  });
  const rolesById = new Map(roles.map((role) => [role.id, role]));
  return collectAccessibleEventActivityScope({
    workspacePermissionKeys: args.access.permissionKeys,
    eventMembershipPermissions: eventMemberships.map((row) => {
      const role = rolesById.get(row.roleId);
      return {
        eventId: row.eventId,
        roleId: row.roleId,
        roleDeletedAt: role?.deletedAt ?? null,
        rolePermissions: role?.permissions ?? [],
      };
    }),
  });
};

/** Reduces workspace-role and event-membership permissions into event activity visibility. */
export const collectAccessibleEventActivityScope = (args: {
  workspacePermissionKeys: ReadonlySet<string>;
  eventMembershipPermissions: readonly EventActivityMembershipPermission[];
}): WorkspaceActivityEventScope => {
  if (args.workspacePermissionKeys.has(EVENT_ACTIVITY_VIEW_PERMISSION)) {
    return { includeAllWorkspaceEvents: true, accessibleEventIds: [] };
  }

  const accessibleEventIds = new Set<string>();
  for (const row of args.eventMembershipPermissions) {
    if (row.roleDeletedAt !== null) continue;
    if (row.rolePermissions.includes(EVENT_ACTIVITY_VIEW_PERMISSION)) {
      accessibleEventIds.add(row.eventId);
    }
  }
  return {
    includeAllWorkspaceEvents: false,
    accessibleEventIds: [...accessibleEventIds],
  };
};
