import type { MutationResolvers } from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { toGraphQLWorkspace } from "@/modules/workspaces/workspace/mapper";
import { recordFileLinked, recordFileUnlinked } from "../activity";
import { loadLinkableFile } from "../helpers/linking";

export const setWorkspaceLogoResolver: NonNullable<
  MutationResolvers["setWorkspaceLogo"]
> = async (_parent, { workspaceId, fileId }, ctx) => {
  const access = await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.update",
  );
  const current = await ctx.repos.workspaces.findById(workspaceId);
  assertFound(current, "Workspace not found");

  if (fileId === current.logoFileId) return toGraphQLWorkspace(current);

  if (!fileId) {
    if (!current.logoFileId) return toGraphQLWorkspace(current);
    const updated = await ctx.db.transaction(async ({ repos }) => {
      const row = await repos.workspaces.setLogoFileId({
        id: workspaceId,
        fileId: null,
      });
      assertFound(row, "Workspace not found");
      await recordFileUnlinked(repos, {
        workspaceId,
        actorUserId: access.membership.userId,
        previousFileId: current.logoFileId as string,
        targetType: "workspace",
        targetId: workspaceId,
      });
      return row;
    });
    return toGraphQLWorkspace(updated);
  }

  const file = await loadLinkableFile(ctx, {
    fileId,
    kind: "workspace_logo",
    workspaceId,
    currentFileId: current.logoFileId,
  });

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const activeFile = await repos.files.guardUploadedActive(fileId);
    if (!activeFile) {
      throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
    }
    const row = await repos.workspaces.setLogoFileId({
      id: workspaceId,
      fileId,
    });
    if (!row) {
      throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
    }
    await recordFileLinked(repos, {
      file: file as typeof file & { workspaceId: string },
      actorUserId: access.membership.userId,
      targetType: "workspace",
      targetId: workspaceId,
      previousFileId: current.logoFileId,
    });
    return row;
  });

  return toGraphQLWorkspace(updated);
};
