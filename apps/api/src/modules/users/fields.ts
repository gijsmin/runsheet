import type { UserResolvers } from "@generated/resolvers";
import { AUTH_PROVIDER_GOOGLE } from "@/modules/auth/constants";
import { toEmailChangeRequest } from "@/modules/auth/mappers/email-change-request";
import { isUploadedVisibleFile } from "@/modules/files/helpers/visibility";
import { toFileParent } from "@/modules/files/mapper";

export const userFieldResolvers: UserResolvers = {
  avatar: async (parent, _args, ctx) => {
    if (!parent.avatarFileId) return null;
    const file = await ctx.loaders.fileById.load(parent.avatarFileId);
    return isUploadedVisibleFile(file) ? toFileParent(file) : null;
  },
  googleIdentity: async (parent, _args, ctx) => {
    if (!ctx.user || ctx.user.id !== parent.id) return null;
    const identity = await ctx.repos.authIdentities.findByUserAndProvider({
      userId: parent.id,
      provider: AUTH_PROVIDER_GOOGLE,
    });
    if (!identity) return null;
    return {
      id: identity.id,
      email: identity.email ?? ctx.user.email,
      linkedAt: identity.createdAt,
    };
  },
  /**
   * Owner-only: anonymous callers and other authenticated users see `null`,
   * so a pending change never leaks to teammates loading a member list.
   * The active filter already drops expired/consumed/cancelled/superseded
   * rows server-side, so a stale cached `me` payload can still surface a
   * pending row only until the next bootstrap refresh.
   */
  pendingEmailChange: async (parent, _args, ctx) => {
    if (!ctx.user || ctx.user.id !== parent.id) return null;
    const row = await ctx.repos.emailChangeRequests.findActiveByUserId(
      parent.id,
    );
    return row ? toEmailChangeRequest(row) : null;
  },
};
