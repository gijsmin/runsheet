import type { MutationResolvers } from "@generated/resolvers";
import { acceptWorkspaceInvitationInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { normalizeEmail } from "@/modules/auth/helpers/email";
import { hashInvitationToken } from "@/modules/workspaces/invitations/token";
import { toWorkspaceMembershipParent } from "@/modules/workspaces/memberships/mapper";
import {
  acceptWorkspaceInvitationForUser,
  assertWorkspaceInvitationCanBeAccepted,
} from "../helpers/accept-workspace-invitation";

/**
 * Accepts an invitation by raw token. Each precondition emits a distinct
 * typed `extensions.code` (`INVITATION_NOT_FOUND`, `INVITATION_REVOKED`,
 * `INVITATION_EXPIRED`, `INVITATION_ALREADY_ACCEPTED`,
 * `INVITATION_EMAIL_MISMATCH`). On success, the invitation is transitioned
 * to ACCEPTED, the membership is created, and `workspace.member_joined` is
 * recorded — all inside a single transaction.
 */
export const acceptWorkspaceInvitationResolver: NonNullable<
  MutationResolvers["acceptWorkspaceInvitation"]
> = async (_parent, { input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(acceptWorkspaceInvitationInputSchema, input);

  const tokenHash = hashInvitationToken(parsed.token);
  const invitation =
    await ctx.repos.workspaceInvitations.findByTokenHash(tokenHash);
  if (!invitation) {
    throw new ApiError("INVITATION_NOT_FOUND", "Invitation not found");
  }
  const now = new Date();
  assertWorkspaceInvitationCanBeAccepted(invitation, now);

  const callerEmail = normalizeEmail(ctx.user.email);
  if (callerEmail !== invitation.email) {
    throw new ApiError(
      "INVITATION_EMAIL_MISMATCH",
      "Invitation email does not match the signed-in user",
    );
  }

  const result = await ctx.db.transaction(async ({ repos }) =>
    acceptWorkspaceInvitationForUser(repos, {
      invitation,
      userId: ctx.user.id,
      actorUserId: ctx.user.id,
      now,
    }),
  );

  if (result.status === "workspace_deactivated") {
    throw new ApiError("WORKSPACE_DEACTIVATED", "Workspace is deactivated");
  }

  return toWorkspaceMembershipParent(result.membership);
};
