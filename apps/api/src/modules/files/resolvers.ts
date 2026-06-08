import type {
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import type { StorageProvider } from "@/core/storage/storage.types";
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

type SignableFile = {
  id: string;
  kind: string;
  status: string;
  deletedAt: Date | null;
  storageKey: string;
};

type SignedDownloadUrl = { url: string; expiresAt: Date } | null;

const signedDownloadUrlCache = new WeakMap<
  StorageProvider,
  WeakMap<SignableFile, Promise<SignedDownloadUrl>>
>();

const canSignFileUrl = (file: { status: string; deletedAt: Date | null }) =>
  file.status === "UPLOADED" && file.deletedAt === null;

const createSignedDownloadUrl = async (
  file: SignableFile,
  storage: StorageProvider,
): Promise<SignedDownloadUrl> => {
  if (!canSignFileUrl(file)) {
    return null;
  }
  const storageCache = getSignedDownloadUrlCache(storage);
  const cached = storageCache.get(file);
  if (cached) return cached;

  const signed = signDownloadUrl(file, storage);
  storageCache.set(file, signed);
  return signed;
};

const getSignedDownloadUrlCache = (
  storage: StorageProvider,
): WeakMap<SignableFile, Promise<SignedDownloadUrl>> => {
  const cached = signedDownloadUrlCache.get(storage);
  if (cached) return cached;
  const next = new WeakMap<SignableFile, Promise<SignedDownloadUrl>>();
  signedDownloadUrlCache.set(storage, next);
  return next;
};

const signDownloadUrl = async (
  file: SignableFile,
  storage: StorageProvider,
): Promise<SignedDownloadUrl> => {
  try {
    return await storage.createPresignedGetUrl({
      key: file.storageKey,
      expiresIn: storage.downloadTtlSeconds,
    });
  } catch (err) {
    logger.warn({
      err,
      file_id: file.id,
      kind: file.kind,
      status: file.status,
      msg: "files.presigned_download_url_failed",
    });
    return null;
  }
};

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
      const signed = await createSignedDownloadUrl(parent, ctx.storage);
      return signed?.url ?? null;
    },
    urlExpiresAt: async (parent, _args, ctx) => {
      const signed = await createSignedDownloadUrl(parent, ctx.storage);
      return signed?.expiresAt ?? null;
    },
  },
} satisfies Pick<Resolvers, FileTypeKey>;
