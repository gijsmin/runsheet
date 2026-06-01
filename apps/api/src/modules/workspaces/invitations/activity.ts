import type { Repositories } from "@runsheet/database";
import { recordActivity } from "@/core/activity/record";

/** Records a `workspace.member_invited` activity row. Metadata never includes the raw token or token hash. */
export const recordWorkspaceMemberInvited = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    invitationId: string;
    invitedEmail: string;
    roleId: string;
    expiresAt: Date;
    eventGrants?: ReadonlyArray<{ eventId: string; roleId: string }>;
  },
): Promise<void> => {
  const metadata: Record<string, unknown> = {
    email: args.invitedEmail,
    role_id: args.roleId,
    expires_at: args.expiresAt.toISOString(),
  };
  if (args.eventGrants && args.eventGrants.length > 0) {
    metadata.event_grants = args.eventGrants.map((grant) => ({
      event_id: grant.eventId,
      role_id: grant.roleId,
    }));
  }
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.member_invited",
    targetType: "workspace_invitation",
    targetId: args.invitationId,
    metadata,
  });
};

/** Records a `workspace.invitation_revoked` activity row. Caller writes this only after the revoke update actually succeeded. */
export const recordWorkspaceInvitationRevoked = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    invitationId: string;
    reason: "manual" | "superseded_by_resend" | "workspace_deactivated";
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.invitation_revoked",
    targetType: "workspace_invitation",
    targetId: args.invitationId,
    metadata: { reason: args.reason },
  });
};

/** Records a `workspace.member_joined` activity row when an invitation is accepted. The target is the new membership id. */
export const recordWorkspaceMemberJoined = async (
  repos: Repositories,
  args: {
    workspaceId: string;
    actorUserId: string;
    membershipId: string;
    invitationId: string;
    roleId: string;
  },
): Promise<void> => {
  await recordActivity(repos, {
    workspaceId: args.workspaceId,
    actorType: "user",
    actorUserId: args.actorUserId,
    type: "workspace.member_joined",
    targetType: "workspace_member",
    targetId: args.membershipId,
    metadata: {
      invitation_id: args.invitationId,
      role_id: args.roleId,
    },
  });
};
