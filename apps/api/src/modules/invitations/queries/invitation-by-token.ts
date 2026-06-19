import type { QueryResolvers } from "@generated/resolvers";
import {
  hashInvitationToken,
  isInvitationTokenFormat,
} from "@runsheet/auth/hashing";
import { env } from "@/app/config";
import { toWorkspaceInvitationPreviewParent } from "../mapper";

/**
 * Public preview for `invitationByToken`. Unauthenticated. Returns the
 * narrow `WorkspaceInvitationPreview` parent or `null` when the token does
 * not match any invitation row. Never echoes the raw token or its hash.
 */
export const invitationByTokenResolver: NonNullable<
  QueryResolvers["invitationByToken"]
> = async (_parent, { token }, ctx) => {
  if (!isInvitationTokenFormat(token)) return null;

  const tokenHash = hashInvitationToken(token, env.TOKEN_SECRET);
  const invitation =
    await ctx.repos.workspaceInvitations.findByTokenHash(tokenHash);
  if (!invitation) return null;
  const workspace = await ctx.repos.workspaces.findById(invitation.workspaceId);
  if (!workspace || workspace.deactivatedAt !== null) return null;
  return toWorkspaceInvitationPreviewParent(invitation);
};
