import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { completeFileUploadResolver } from "./mutations/complete-file-upload";
import { createFileUploadResolver } from "./mutations/create-file-upload";
import { deleteFileResolver } from "./mutations/delete-file";
import { setEventImageResolver } from "./mutations/set-event-image";
import { setUserAvatarResolver } from "./mutations/set-user-avatar";
import { setWorkspaceLogoResolver } from "./mutations/set-workspace-logo";
import { fileResolver } from "./queries/file";

type FileQueryKey = "file";

type FileMutationKey =
  | "createFileUpload"
  | "completeFileUpload"
  | "setWorkspaceLogo"
  | "setEventImage"
  | "setUserAvatar"
  | "deleteFile";

type FileTypeKey = "File";

const canSignFileUrl = (file: { status: string; deletedAt: Date | null }) =>
  file.status === "UPLOADED" && file.deletedAt === null;

export const fileQueryResolvers = {
  file: fileResolver,
} satisfies Pick<QueryResolvers, FileQueryKey>;

export const fileMutationResolvers = {
  createFileUpload: createFileUploadResolver,
  completeFileUpload: completeFileUploadResolver,
  setWorkspaceLogo: setWorkspaceLogoResolver,
  setEventImage: setEventImageResolver,
  setUserAvatar: setUserAvatarResolver,
  deleteFile: deleteFileResolver,
} satisfies Pick<MutationResolvers, FileMutationKey>;

export const fileTypeResolvers = {
  File: {
    url: async (parent, _args, ctx) => {
      if (!canSignFileUrl(parent)) {
        return null;
      }
      try {
        const signed = await ctx.storage.createPresignedGetUrl({
          key: parent.storageKey,
          expiresIn: ctx.storage.downloadTtlSeconds,
        });
        return signed.url;
      } catch {
        return null;
      }
    },
    urlExpiresAt: (parent, _args, ctx) => {
      if (!canSignFileUrl(parent)) {
        return null;
      }
      return new Date(Date.now() + ctx.storage.downloadTtlSeconds * 1000);
    },
  },
} satisfies Pick<Resolvers, FileTypeKey>;
