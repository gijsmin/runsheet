import {
  FILE_DOWNLOAD_TTL_SECONDS,
  FILE_MAX_BYTES,
  FILE_UPLOAD_TTL_SECONDS,
} from "./constants";
import { createS3StorageProvider } from "./s3.provider";
import type { StorageConfig, StorageProvider } from "./storage.types";
import { StorageNotConfiguredError } from "./storage.types";

/** Creates the configured object-storage provider, or a lazy local/test placeholder. */
export const createStorageProvider = (
  config: StorageConfig,
): StorageProvider => {
  if (config.isConfigured) {
    return createS3StorageProvider({
      ...config,
      bucket: requireConfig(config.bucket, "S3_BUCKET"),
      accessKeyId: requireConfig(config.accessKeyId, "S3_ACCESS_KEY_ID"),
      secretAccessKey: requireConfig(
        config.secretAccessKey,
        "S3_SECRET_ACCESS_KEY",
      ),
    });
  }

  return createUnconfiguredStorageProvider();
};

const createUnconfiguredStorageProvider = (): StorageProvider => ({
  provider: "s3",
  bucket: null,
  isConfigured: false,
  uploadTtlSeconds: FILE_UPLOAD_TTL_SECONDS,
  downloadTtlSeconds: FILE_DOWNLOAD_TTL_SECONDS,
  maxBytes: FILE_MAX_BYTES,
  createPresignedPutUrl: () => Promise.reject(new StorageNotConfiguredError()),
  createPresignedGetUrl: () => Promise.reject(new StorageNotConfiguredError()),
  headObject: () => Promise.reject(new StorageNotConfiguredError()),
  getObjectStream: () => Promise.reject(new StorageNotConfiguredError()),
  putObject: () => Promise.reject(new StorageNotConfiguredError()),
  deleteObject: () => Promise.reject(new StorageNotConfiguredError()),
});

const requireConfig = (
  value: string | null | undefined,
  name: string,
): string => {
  if (!value) throw new Error(`${name} is required`);
  return value;
};
