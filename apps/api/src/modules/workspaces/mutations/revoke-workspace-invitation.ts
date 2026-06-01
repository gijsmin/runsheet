import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { assertFound } from "../helpers/assertions";
import { recordWorkspaceInvitationRevoked } from "../invitations/activity";
import { toWorkspaceInvitationParent } from "../invitations/mapper";

/** Revokes a pending workspace invitation by id. Rejects already-accepted or already-revoked rows. */
export const revokeWorkspaceInvitationResolver: NonNullable<
  MutationResolvers["revokeWorkspaceInvitation"]
> = async (_parent, { invitationId }, ctx) => {
  const invitation =
    await ctx.repos.workspaceInvitations.findById(invitationId);
  assertFound(invitation, "Invitation not found");

  const access = await requireWorkspacePermission(
    ctx,
    invitation.workspaceId,
    "workspace.members.invite",
  );

  // Prechecks give callers a meaningful precondition error before we attempt
  // the conditional update.
  if (invitation.acceptedAt !== null) {
    throw new ApiError("INVALID_INPUT", "Invitation has already been accepted");
  }
  if (invitation.revokedAt !== null) {
    throw new ApiError("INVALID_INPUT", "Invitation is already revoked");
  }

  const now = new Date();
  const updated = await ctx.db.transaction(async ({ repos }) => {
    const next = await repos.workspaceInvitations.markRevokedIfPending({
      id: invitation.id,
      revokedAt: now,
    });
    if (!next) {
      // Lost a race; whatever caused it (accept/revoke) is a stale-input state.
      throw new ApiError("INVALID_INPUT", "Invitation is not valid");
    }
    await recordWorkspaceInvitationRevoked(repos, {
      workspaceId: invitation.workspaceId,
      actorUserId: access.membership.userId,
      invitationId: invitation.id,
      reason: "manual",
    });
    return next;
  });

  return toWorkspaceInvitationParent(updated, now);
};
