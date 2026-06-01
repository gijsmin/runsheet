import type { Repositories, RoleScope } from "@runsheet/database";
import type { ChangedFields } from "@/core/activity/changes";
import { recordActivity } from "@/core/activity/record";

/** Records a custom role creation activity row with canonical identity metadata. */
export const recordRoleCreated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    roleName: string;
    roleId: string;
    scope: RoleScope;
    isSystem: boolean;
    initialPermissionCount: number;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "role.created",
    summary: args.roleName,
    targetType: "role",
    targetId: args.roleId,
    metadata: {
      role_id: args.roleId,
      scope: args.scope,
      is_system: args.isSystem,
      workspace_id: args.workspaceId,
      name: args.roleName,
      initial_permission_count: args.initialPermissionCount,
    },
  });
};

/** Records a custom role field update activity row with identity fields plus per-field diffs. */
export const recordRoleUpdated = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    roleName: string;
    roleId: string;
    scope: RoleScope;
    isSystem: boolean;
    changes: ChangedFields;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "role.updated",
    summary: args.roleName,
    targetType: "role",
    targetId: args.roleId,
    metadata: {
      role_id: args.roleId,
      scope: args.scope,
      is_system: args.isSystem,
      workspace_id: args.workspaceId,
      ...args.changes,
    },
  });
};

/** Records a custom role deletion activity row. */
export const recordRoleDeleted = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    roleName: string;
    roleId: string;
    scope: RoleScope;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "role.deleted",
    summary: args.roleName,
    targetType: "role",
    targetId: args.roleId,
    metadata: {
      role_id: args.roleId,
      scope: args.scope,
      workspace_id: args.workspaceId,
    },
  });
};

/** Records a deleted role restoration activity row. */
export const recordRoleRestored = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    roleName: string;
    roleId: string;
    scope: RoleScope;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "role.restored",
    summary: args.roleName,
    targetType: "role",
    targetId: args.roleId,
    metadata: {
      role_id: args.roleId,
      scope: args.scope,
      workspace_id: args.workspaceId,
    },
  });
};

/** Records a role permission set replacement with identity fields plus added/removed diffs. */
export const recordRolePermissionsChanged = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    roleName: string;
    roleId: string;
    scope: RoleScope;
    isSystem: boolean;
    added: string[];
    removed: string[];
    finalCount: number;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "role.permissions_changed",
    summary: args.roleName,
    targetType: "role",
    targetId: args.roleId,
    metadata: {
      role_id: args.roleId,
      scope: args.scope,
      is_system: args.isSystem,
      workspace_id: args.workspaceId,
      added: args.added,
      removed: args.removed,
      final_count: args.finalCount,
    },
  });
};
