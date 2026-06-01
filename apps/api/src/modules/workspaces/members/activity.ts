import type { Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

/** Records a workspace member role change activity row. */
export const recordWorkspaceMemberRoleChanged = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    memberId: string;
    previousRoleId: string;
    newRoleId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.member_role_changed",
    targetType: "workspace_member",
    targetId: args.memberId,
    metadata: {
      role_id: {
        from: args.previousRoleId,
        to: args.newRoleId,
      },
    },
  });
};

/** Records a workspace member removal activity row. */
export const recordWorkspaceMemberRemoved = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    memberId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.member_removed",
    targetType: "workspace_member",
    targetId: args.memberId,
  });
};

/** Records a `workspace.member_left` activity row for self-removal. */
export const recordWorkspaceMemberLeft = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    memberId: string;
    cascadedEventMembershipsCount: number;
    summary: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.member_left",
    targetType: "workspace_member",
    targetId: args.memberId,
    summary: args.summary,
    metadata: {
      cascaded_event_memberships: args.cascadedEventMembershipsCount,
    },
  });
};

/** Records the workspace-level `workspace.ownership_transferred` summary row. */
export const recordWorkspaceOwnershipTransferred = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    fromMembershipId: string;
    toMembershipId: string;
    demotedToRoleId: string;
    summary: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.ownership_transferred",
    targetType: "workspace",
    targetId: args.workspaceId,
    summary: args.summary,
    metadata: {
      from_membership_id: args.fromMembershipId,
      to_membership_id: args.toMembershipId,
      demoted_to_role_id: args.demotedToRoleId,
    },
  });
};
