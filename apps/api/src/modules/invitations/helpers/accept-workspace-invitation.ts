import type {
  Repositories,
  WorkspaceInvitation,
  WorkspaceMembership,
} from "@runsheet/database";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import {
  assertPlanLimitAllowed,
  canInviteWorkspaceUser,
  recomputeOverLimit,
} from "@/modules/billing/entitlements";
import {
  recordWorkspaceInvitationRevoked,
  recordWorkspaceMemberJoined,
} from "@/modules/workspaces/invitations/activity";
import { materializeInvitationEventGrants } from "@/modules/workspaces/invitations/event-grants";

export type AcceptWorkspaceInvitationForUserResult =
  | { status: "accepted"; membership: WorkspaceMembership }
  | { status: "workspace_deactivated" };

export const assertWorkspaceInvitationCanBeAccepted = (
  invitation: WorkspaceInvitation,
  now: Date,
): void => {
  if (invitation.revokedAt !== null) {
    throw new ApiError("INVITATION_REVOKED", "Invitation has been revoked");
  }
  if (invitation.expiresAt.getTime() <= now.getTime()) {
    throw new ApiError("INVITATION_EXPIRED", "Invitation has expired");
  }
  if (invitation.acceptedAt !== null) {
    throw new ApiError(
      "INVITATION_ALREADY_ACCEPTED",
      "Invitation has already been accepted",
    );
  }
};

export const acceptWorkspaceInvitationForUser = async (
  repos: Repositories,
  args: {
    invitation: WorkspaceInvitation;
    userId: string;
    actorUserId: string;
    now: Date;
  },
): Promise<AcceptWorkspaceInvitationForUserResult> => {
  const { invitation, userId, actorUserId, now } = args;

  await repos.workspaceMemberships.lockWorkspaceMemberships(
    invitation.workspaceId,
  );
  const workspace = await repos.workspaces.findByIdForUpdate(
    invitation.workspaceId,
  );
  if (!workspace || workspace.deactivatedAt !== null) {
    const revoked = await repos.workspaceInvitations.markRevokedIfPending({
      id: invitation.id,
      revokedAt: now,
    });
    if (revoked) {
      await recordWorkspaceInvitationRevoked(repos, {
        workspaceId: invitation.workspaceId,
        actorUserId,
        invitationId: invitation.id,
        reason: "workspace_deactivated",
      });
    }
    return { status: "workspace_deactivated" };
  }

  assertPlanLimitAllowed(
    await canInviteWorkspaceUser(repos, invitation.workspaceId),
  );

  const accepted = await repos.workspaceInvitations.markAcceptedIfPending({
    id: invitation.id,
    acceptedAt: now,
    acceptedByUserId: userId,
  });
  if (!accepted) {
    throw new ApiError(
      "INVITATION_ALREADY_ACCEPTED",
      "Invitation has already been accepted",
    );
  }

  let createdMembership: WorkspaceMembership;
  try {
    createdMembership = await repos.workspaceMemberships.create({
      workspaceId: invitation.workspaceId,
      userId,
      roleId: invitation.roleId,
      status: "active",
      joinedAt: now,
      invitedBy: invitation.invitedBy,
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError(
        "CONFLICT",
        "User is already an active member of this workspace",
      );
    }
    throw mapPostgresError(err) ?? err;
  }

  await recordWorkspaceMemberJoined(repos, {
    workspaceId: invitation.workspaceId,
    actorUserId,
    membershipId: createdMembership.id,
    invitationId: invitation.id,
    roleId: invitation.roleId,
  });

  await materializeInvitationEventGrants(repos, {
    invitation,
    workspaceMembershipId: createdMembership.id,
  });

  await recomputeOverLimit(repos, invitation.workspaceId);

  return { status: "accepted", membership: createdMembership };
};
