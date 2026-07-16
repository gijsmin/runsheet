import type { WorkspaceResolvers } from "@generated/resolvers";
import { toAuthUser } from "@/modules/auth/mapper";
import { isUploadedVisibleFile } from "@/modules/files/helpers/visibility";
import { toFileParent } from "@/modules/files/mapper";
import { toUser } from "@/modules/users/mapper";
import { workspaceViewerPermissionsResolver } from "./viewer-permissions";
import { workspaceViewerRoleResolver } from "./viewer-role";

/** Field resolvers for `Workspace`. Scalar columns come from the parent shape. */
export const workspaceFieldResolvers: WorkspaceResolvers = {
  logo: async (parent, _args, ctx) => {
    if (!parent.logoFileId) return null;
    const file = await ctx.loaders.fileById.load(parent.logoFileId);
    return isUploadedVisibleFile(file) ? toFileParent(file) : null;
  },
  deactivatedBy: async (parent, _args, ctx) => {
    if (!parent.deactivatedBy) return null;
    const row = await ctx.loaders.userById.load(parent.deactivatedBy);
    return row ? toUser(toAuthUser(row)) : null;
  },
  role: workspaceViewerRoleResolver,
  permissions: workspaceViewerPermissionsResolver,
  eventCount: async (parent, _args, ctx) => {
    if (!ctx.user) return 0;
    return ctx.repos.events.countVisibleForWorkspace({
      workspaceId: parent.id,
      viewerId: ctx.user.id,
    });
  },
};
