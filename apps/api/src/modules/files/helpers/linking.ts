import type { File, FileKind } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireAuth } from "@/core/graphql/guards";
import { assertFileExists, assertFileNotDeleted } from "./assertions";

export const loadLinkableFile = async (
  ctx: GraphQLContext,
  args: {
    fileId: string;
    kind: FileKind;
    workspaceId?: string | null;
    eventId?: string | null;
    userId?: string | null;
    currentFileId?: string | null;
  },
): Promise<File> => {
  requireAuth(ctx);
  const file = await ctx.repos.files.findById(args.fileId);
  assertFileExists(file);
  assertFileNotDeleted(file);
  if (file.status !== "uploaded") {
    throw new ApiError("FILE_NOT_UPLOADED", "File is not uploaded");
  }
  if (file.kind !== args.kind) {
    throw new ApiError("INVALID_INPUT", "File kind does not match target slot");
  }
  if (file.workspaceId !== (args.workspaceId ?? null)) {
    throw new ApiError("FORBIDDEN", "File workspace scope does not match");
  }
  if (file.eventId !== (args.eventId ?? null)) {
    throw new ApiError("FORBIDDEN", "File event scope does not match");
  }
  if (file.userId !== (args.userId ?? null)) {
    throw new ApiError("FORBIDDEN", "File user scope does not match");
  }
  if (file.uploadedBy !== ctx.user.id && args.currentFileId !== file.id) {
    throw new ApiError("FORBIDDEN", "Cannot link another user's file");
  }
  return file;
};
