import type { Readable } from "node:stream";
import type { FileKind } from "@runsheet/database";
import { fileTypeFromBuffer } from "file-type";
import { ApiError } from "@/core/errors/api-error";
import type { StorageProvider } from "@/core/storage/storage.types";
import {
  type AllowedFileMimeType,
  isAllowedFileMimeTypeForKind,
} from "./validation";

const FILE_MAGIC_BYTES_READ_LIMIT = 8192;

export const detectAllowedMimeType = async (
  stream: Readable,
): Promise<AllowedFileMimeType> => {
  return detectAllowedMimeTypeForFileKind(stream, "user_avatar");
};

export const detectAllowedMimeTypeForFileKind = async (
  stream: Readable,
  kind: FileKind,
): Promise<AllowedFileMimeType> => {
  const detected = await fileTypeFromBuffer(await readStreamBuffer(stream));
  if (!isAllowedFileMimeTypeForKind(kind, detected?.mime)) {
    throw new ApiError("FILE_UPLOAD_FAILED", "Uploaded file type is invalid");
  }
  return detected.mime;
};

export const detectAllowedStorageObjectMimeType = async (
  storage: StorageProvider,
  key: string,
  kind: FileKind,
): Promise<AllowedFileMimeType> => {
  const stream = await storage.getObjectStream({
    key,
    range: { start: 0, end: FILE_MAGIC_BYTES_READ_LIMIT - 1 },
  });
  return detectAllowedMimeTypeForFileKind(stream, kind);
};

const readStreamBuffer = async (stream: Readable): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
};
