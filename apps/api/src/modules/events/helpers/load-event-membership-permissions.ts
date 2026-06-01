import type { Repositories, Role } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

type EventPermissionRole = Pick<Role, "id" | "deletedAt" | "permissions">;

export type EventMembershipPermissionPlan = {
  roleIds: string[];
  roles: EventPermissionRole[];
};

/** Unions permissions for resolved event-membership roles, rejecting missing or deleted roles. */
export const collectEventMembershipPermissions = (
  plan: EventMembershipPermissionPlan,
): Set<string> => {
  const rolesById = new Map(plan.roles.map((role) => [role.id, role]));
  const result = new Set<string>();
  for (const roleId of new Set(plan.roleIds)) {
    const role = rolesById.get(roleId);
    if (!role) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Event membership role could not be resolved",
      );
    }
    if (role.deletedAt !== null) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Event membership role is deleted",
      );
    }
    for (const key of role.permissions) result.add(key);
  }
  return result;
};

/** Loads and unions permissions from every event-membership role for a membership/event pair. */
export const loadEventMembershipPermissions = async (
  repos: Repositories,
  workspaceId: string,
  workspaceMembershipId: string,
  eventId: string,
): Promise<Set<string>> => {
  const rows = await repos.eventMemberships.listByFilter({
    workspaceId,
    workspaceMembershipId,
    eventId,
  });
  if (rows.length === 0) return new Set<string>();

  const roleIds = [...new Set(rows.map((row) => row.roleId))];
  const roles = await repos.roles.findByIds({ ids: roleIds });
  return collectEventMembershipPermissions({ roleIds, roles });
};
