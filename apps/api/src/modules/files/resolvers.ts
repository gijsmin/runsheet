import type {
  FileKind as GraphQLFileKind,
  MutationResolvers,
  QueryResolvers,
  Resolvers,
} from "@generated/resolvers";
import type { StorageProvider } from "@/core/storage/storage.types";
import { isPublicFileKind } from "./helpers/file-visibility";
import { toDbFileKind } from "./helpers/validation";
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

type ResolvableFile = {
  kind: GraphQLFileKind;
  status: string;
  deletedAt: Date | null;
  storageKey: string;
};

const isServableFile = (file: { status: string; deletedAt: Date | null }) =>
  file.status === "UPLOADED" && file.deletedAt === null;

/**
 * Resolves a file to its stable, non-expiring public URL. Only uploaded,
 * non-deleted, public-safe files get a URL; anything else (including non-public
 * kinds and local dev without a public base URL) resolves to null. Reads are
 * never signed — signed URLs exist only for uploads. `parent.kind` is the
 * GraphQL enum, so it is mapped to the DB kind for the public/private check.
 */
const resolveFileDisplayUrl = (
  file: ResolvableFile,
  storage: StorageProvider,
): string | null => {
  if (!isServableFile(file)) return null;
  if (!isPublicFileKind(toDbFileKind(file.kind))) return null;
  return storage.getPublicUrl(file.storageKey);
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
    url: (parent, _args, ctx) => resolveFileDisplayUrl(parent, ctx.storage),
  },
} satisfies Pick<Resolvers, FileTypeKey>;
