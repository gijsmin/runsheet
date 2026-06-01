import type { Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

type EventMembershipActivityArgs = {
  workspaceId: string;
  actorUserId: string;
  eventId: string;
  eventMembershipId: string;
  workspaceMembershipId: string;
  roleId: string;
};

/** Records an `event.membership_granted` activity row. */
export const recordEventMembershipGranted = async (
  repos: Repositories,
  args: EventMembershipActivityArgs,
): Promise<void> =>
  recordEventMembershipActivity(repos, "event.membership_granted", args);

/** Records an `event.membership_revoked` activity row. */
export const recordEventMembershipRevoked = async (
  repos: Repositories,
  args: EventMembershipActivityArgs,
): Promise<void> =>
  recordEventMembershipActivity(repos, "event.membership_revoked", args);

const recordEventMembershipActivity = (
  repos: Repositories,
  type: "event.membership_granted" | "event.membership_revoked",
  args: EventMembershipActivityArgs,
): Promise<void> =>
  recordActivity(repos, {
    workspaceId: args.workspaceId,
    eventId: args.eventId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type,
    targetType: "event_membership",
    targetId: args.eventMembershipId,
    metadata: {
      workspace_membership_id: args.workspaceMembershipId,
      role_id: args.roleId,
      event_id: args.eventId,
    },
  });
