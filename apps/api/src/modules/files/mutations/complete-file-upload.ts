import type { MutationResolvers } from "@generated/resolvers";
import type { File } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import type { StorageProvider } from "@/core/storage/storage.types";
import { recordFileUploaded } from "../activity";
import { assertFileExists, assertFileNotDeleted } from "../helpers/assertions";
import { detectAllowedStorageObjectMimeType } from "../helpers/magic-bytes";
import { assertFileWorkspaceActive } from "../helpers/workspace-status";
import { toFileParent } from "../mapper";

export const completeFileUploadResolver: NonNullable<
  MutationResolvers["completeFileUpload"]
> = async (_parent, { fileId }, ctx) => {
  requireAuth(ctx);

  const file = await ctx.repos.files.findById(fileId);
  assertFileExists(file);
  if (file.uploadedBy !== ctx.user.id) {
    throw new ApiError("FORBIDDEN", "Only the uploader can complete upload");
  }
  assertFileNotDeleted(file);
  await assertFileWorkspaceActive(ctx.repos, file);
  if (file.status === "uploaded") return toFileParent(file);
  if (file.status === "failed") {
    throw new ApiError("FILE_UPLOAD_FAILED", "File upload already failed");
  }
  if (Date.now() > file.uploadExpiresAt.getTime()) {
    await ctx.repos.files.markFailed(file.id);
    throw new ApiError("FILE_UPLOAD_EXPIRED", "File upload expired");
  }

  let validation: { mimeType: string; sizeBytes: number };
  try {
    validation = await validateUploadedObject(ctx.storage, file);
  } catch (err) {
    if (!isUploadValidationError(err)) {
      logger.error({
        err,
        file_id: file.id,
        kind: file.kind,
        msg: "files.complete_upload_storage_check_failed",
      });
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "File upload could not be verified",
      );
    }

    logger.warn({
      file_id: file.id,
      kind: file.kind,
      reason: readUploadValidationReason(err),
      msg: "files.complete_upload_validation_failed",
    });
    await ctx.repos.files.markFailed(file.id);
    throw new ApiError("FILE_UPLOAD_FAILED", "File upload validation failed");
  }

  const updated = await ctx.db.transaction(async ({ repos }) => {
    const row = await repos.files.markUploaded(file.id, {
      mimeType: validation.mimeType,
      sizeBytes: validation.sizeBytes,
    });
    if (!row) return resolveUploadRace(repos.files.findById(file.id));
    if (row.workspaceId !== null) {
      await recordFileUploaded(repos, {
        file: row as File & { workspaceId: string },
        actorUserId: ctx.user.id,
      });
    }
    return row;
  });

  return toFileParent(updated);
};

const validateUploadedObject = async (
  storage: StorageProvider,
  file: File,
): Promise<{ mimeType: string; sizeBytes: number }> => {
  const head = await storage.headObject({ key: file.storageKey });
  if (!head.exists) {
    throw uploadValidationError("head_object_missing");
  }
  const contentLength = head.contentLength;
  if (typeof contentLength !== "number") {
    throw uploadValidationError("content_length_missing");
  }
  if (file.sizeBytes === null) {
    throw uploadValidationError("file_size_bytes_null");
  }
  if (contentLength !== file.sizeBytes) {
    throw uploadValidationError("size_mismatch");
  }
  if (contentLength > storage.maxBytes) {
    throw uploadValidationError("size_exceeds_max");
  }
  // x-amz-meta-* metadata is defense-in-depth: the storage key path is
  // server-generated and already encodes file.id and file.kind. Some
  // S3-compatible backends (notably S3Proxy with the filesystem backend)
  // do not persist user metadata, so each field must only fail when it is
  // present and does not match — never when it is absent.
  const metadata = head.metadata ?? {};
  const metadataFileId = metadata["file-id"];
  if (metadataFileId !== undefined && metadataFileId !== file.id) {
    throw uploadValidationError("metadata_file_id_mismatch");
  }
  if (metadata.kind !== undefined && metadata.kind !== file.kind) {
    throw uploadValidationError("metadata_kind_mismatch");
  }
  const uploadedBy = metadata["uploaded-by"];
  if (uploadedBy !== undefined && uploadedBy !== file.uploadedBy) {
    throw uploadValidationError("metadata_uploaded_by_mismatch");
  }
  if (!file.mimeType) {
    throw uploadValidationError("file_mime_type_null");
  }

  const detectedMimeType = await detectAllowedStorageObjectMimeType(
    storage,
    file.storageKey,
  );
  if (detectedMimeType !== file.mimeType) {
    throw uploadValidationError("mime_type_mismatch");
  }

  return { mimeType: detectedMimeType, sizeBytes: contentLength };
};

const resolveUploadRace = async (
  rowPromise: Promise<File | null>,
): Promise<File> => {
  const row = await rowPromise;
  assertFileExists(row);
  assertFileNotDeleted(row);
  if (row.status === "uploaded") return row;
  throw new ApiError("FILE_UPLOAD_FAILED", "File upload failed");
};

const uploadValidationError = (reason: string): ApiError =>
  new ApiError("FILE_UPLOAD_FAILED", "File upload validation failed", {
    details: { reason },
  });

const isUploadValidationError = (err: unknown): err is ApiError =>
  err instanceof ApiError && err.code === "FILE_UPLOAD_FAILED";

const readUploadValidationReason = (err: ApiError): string =>
  typeof err.details?.reason === "string" ? err.details.reason : "unknown";
