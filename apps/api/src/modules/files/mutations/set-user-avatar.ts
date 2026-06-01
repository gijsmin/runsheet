import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import { requireAuth } from "@/core/graphql/guards";
import { toAuthUser } from "@/modules/auth/mapper";
import { toUser } from "@/modules/users/mapper";
import { loadLinkableFile } from "../helpers/linking";

export const setUserAvatarResolver: NonNullable<
  MutationResolvers["setUserAvatar"]
> = async (_parent, { fileId }, ctx) => {
  requireAuth(ctx);
  const current = await ctx.repos.users.findById(ctx.user.id);
  assertFound(current, "User not found");
  if (fileId === current.avatarFileId) return toUser(toAuthUser(current));

  if (fileId) {
    await loadLinkableFile(ctx, {
      fileId,
      kind: "user_avatar",
      userId: ctx.user.id,
      currentFileId: current.avatarFileId,
    });
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    if (fileId) {
      const activeFile = await repos.files.guardUploadedActive(fileId);
      if (!activeFile) {
        throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
      }
    }
    return repos.users.setAvatarFileId({
      id: ctx.user.id,
      fileId: fileId ?? null,
    });
  });
  if (!updated) {
    throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
  }
  return toUser(toAuthUser(updated));
};
