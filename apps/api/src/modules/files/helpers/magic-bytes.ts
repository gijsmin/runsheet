import type { Readable } from "node:stream";
import { fileTypeFromBuffer } from "file-type";
import { ApiError } from "@/core/errors/api-error";
import type { StorageProvider } from "@/core/storage/storage.types";
import { type AllowedFileMimeType, isAllowedFileMimeType } from "./validation";

const FILE_MAGIC_BYTES_READ_LIMIT = 8192;

export const detectAllowedMimeType = async (
  stream: Readable,
): Promise<AllowedFileMimeType> => {
  const detected = await fileTypeFromBuffer(await readStreamBuffer(stream));
  if (!isAllowedFileMimeType(detected?.mime)) {
    throw new ApiError("FILE_UPLOAD_FAILED", "Uploaded file type is invalid");
  }
  return detected.mime;
};

export const detectAllowedStorageObjectMimeType = async (
  storage: StorageProvider,
  key: string,
): Promise<AllowedFileMimeType> => {
  const stream = await storage.getObjectStream({
    key,
    range: { start: 0, end: FILE_MAGIC_BYTES_READ_LIMIT - 1 },
  });
  return detectAllowedMimeType(stream);
};

const readStreamBuffer = async (stream: Readable): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
};
