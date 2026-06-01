import type { Readable } from "node:stream";

export type StorageHeader = {
  name: string;
  value: string;
};

export type StorageMetadata = Record<string, string>;

/** @public */
export type StorageRange = {
  start: number;
  end: number;
};

export type StorageConfig = {
  provider: "s3";
  endpoint?: string | undefined;
  region: string;
  bucket: string | null;
  accessKeyId?: string | undefined;
  secretAccessKey?: string | undefined;
  forcePathStyle: boolean;
  isConfigured: boolean;
};

export type CreatePresignedPutUrlInput = {
  key: string;
  contentType: string;
  expiresIn: number;
  metadata: StorageMetadata;
};

export type CreatePresignedPutUrlResult = {
  url: string;
  method: "PUT";
  headers: StorageHeader[];
  expiresAt: Date;
};

export type CreatePresignedGetUrlInput = {
  key: string;
  expiresIn: number;
};

export type CreatePresignedGetUrlResult = {
  url: string;
  expiresAt: Date;
};

export type HeadObjectResult = {
  exists: boolean;
  contentLength?: number | undefined;
  contentType?: string | undefined;
  metadata?: StorageMetadata | undefined;
};

/** @public */
export type GetObjectStreamInput = {
  key: string;
  range?: StorageRange | undefined;
};

/** @public */
export type DeleteObjectInput = {
  key: string;
};

/** @public */
export type PutObjectInput = {
  key: string;
  body: Buffer | Uint8Array | string;
  contentType: string;
  metadata?: StorageMetadata | undefined;
};

export type StorageProvider = {
  provider: "s3";
  bucket: string | null;
  isConfigured: boolean;
  uploadTtlSeconds: number;
  downloadTtlSeconds: number;
  maxBytes: number;
  createPresignedPutUrl: (
    input: CreatePresignedPutUrlInput,
  ) => Promise<CreatePresignedPutUrlResult>;
  createPresignedGetUrl: (
    input: CreatePresignedGetUrlInput,
  ) => Promise<CreatePresignedGetUrlResult>;
  headObject: (input: { key: string }) => Promise<HeadObjectResult>;
  getObjectStream: (input: GetObjectStreamInput) => Promise<Readable>;
  putObject: (input: PutObjectInput) => Promise<void>;
  deleteObject: (input: DeleteObjectInput) => Promise<void>;
};

/** Error thrown when a local/test storage method is used without S3 config. */
export class StorageNotConfiguredError extends Error {
  constructor() {
    super("Object storage is not configured");
    this.name = "StorageNotConfiguredError";
  }
}

/** Error thrown when a storage object cannot be fetched as a stream. */
export class StorageObjectNotFoundError extends Error {
  constructor() {
    super("Storage object not found");
    this.name = "StorageObjectNotFoundError";
  }
}
