import type { Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

/** Records an `event.membership_granted` activity row. */
export const recordEventMembershipGranted = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventMembershipId: string;
    workspaceMembershipId: string;
    roleId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.membership_granted",
    targetType: "event_membership",
    targetId: args.eventMembershipId,
    metadata: {
      workspace_membership_id: args.workspaceMembershipId,
      role_id: args.roleId,
      event_id: args.eventId,
    },
  });
};

/** Records an `event.membership_revoked` activity row. */
export const recordEventMembershipRevoked = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    eventId: string;
    eventMembershipId: string;
    workspaceMembershipId: string;
    roleId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "event.membership_revoked",
    targetType: "event_membership",
    targetId: args.eventMembershipId,
    metadata: {
      workspace_membership_id: args.workspaceMembershipId,
      role_id: args.roleId,
      event_id: args.eventId,
    },
  });
};
