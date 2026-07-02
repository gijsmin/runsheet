import type { MutationResolvers } from "@generated/resolvers";
import type { File } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { requireEventSettingsWritePermission } from "@/modules/events/helpers/permissions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { recordFileDeleted } from "../activity";
import { assertFileExists, assertFileNotDeleted } from "../helpers/assertions";
import { assertFileWorkspaceActive } from "../helpers/workspace-status";
import { toFileParent } from "../mapper";

export const deleteFileResolver: NonNullable<
  MutationResolvers["deleteFile"]
> = async (_parent, { fileId }, ctx) => {
  requireAuth(ctx);
  const file = await ctx.repos.files.findById(fileId);
  assertFileExists(file);
  assertFileNotDeleted(file);
  await assertFileWorkspaceActive(ctx.repos, file);

  await assertDeleteAuthorized(ctx, file);

  if (file.status === "uploaded") {
    const references = await ctx.repos.files.findActiveFileReferences(file.id);
    if (references.length > 0) {
      throw new ApiError("FILE_STILL_LINKED", "File is still linked");
    }
  }

  const deleted = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.files.markDeletedIfUnreferenced(file.id);
    if (!row) {
      const references = await repos.files.findActiveFileReferences(file.id);
      if (references.length > 0) {
        throw new ApiError("FILE_STILL_LINKED", "File is still linked");
      }
      throw new ApiError("FILE_ALREADY_DELETED", "File is already deleted");
    }
    if (row.workspaceId !== null) {
      await recordFileDeleted(repos, {
        file: row,
        workspaceId: row.workspaceId,
        actorUserId: ctx.user.id,
      });
    }
    return row;
  });

  try {
    await ctx.storage.deleteObject({ key: deleted.storageKey });
    await ctx.repos.files.markStorageDeleted(deleted.id);
  } catch (err) {
    logger.warn({
      file_id: deleted.id,
      kind: deleted.kind,
      reason: safeErrorName(err),
      msg: "files.storage_delete_failed",
    });
    // Product delete remains successful; storage cleanup can be retried later.
  }

  const refreshed = await ctx.repos.files.findById(deleted.id);
  return toFileParent(refreshed ?? deleted);
};

const safeErrorName = (err: unknown): string =>
  err instanceof Error && err.name ? err.name : "Error";

const assertDeleteAuthorized = async (
  ctx: GraphQLContext,
  file: File,
): Promise<void> => {
  requireAuth(ctx);

  // The uploader can always clean up their own file (active links are still
  // guarded by the FILE_STILL_LINKED check in the caller).
  if (file.uploadedBy === ctx.user.id) return;

  // Authorize before touching event state; deletion is cleanup, not an edit, so
  // archival is not enforced here (assertEventEditable is for setEventImage).
  if (file.kind === "event_image" && file.workspaceId && file.eventId) {
    await requireEventSettingsWritePermission(ctx, {
      workspaceId: file.workspaceId,
      eventId: file.eventId,
      writePermission: "event.update",
    });
    return;
  }

  if (file.status !== "uploaded") {
    throw new ApiError("FORBIDDEN", "Only the uploader can delete this file");
  }

  if (file.kind === "workspace_logo" && file.workspaceId) {
    await requireWorkspacePermission(ctx, file.workspaceId, "workspace.update");
    return;
  }

  if (file.kind === "user_avatar" && file.userId === ctx.user.id) return;

  throw new ApiError("FORBIDDEN", "Missing file delete permission");
};
