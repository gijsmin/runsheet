import { Readable } from "node:stream";
import type {
  CreatePresignedGetUrlInput,
  CreatePresignedGetUrlResult,
  CreatePresignedPutUrlInput,
  CreatePresignedPutUrlResult,
  HeadObjectResult,
  StorageMetadata,
  StorageProvider,
} from "@/core/storage/storage.types";

type StoredObject = {
  body: Buffer;
  contentType: string;
  metadata: StorageMetadata;
};

export type InMemoryStorageProvider = StorageProvider & {
  putObject: (args: {
    key: string;
    body: Buffer | string;
    contentType: string;
    metadata?: StorageMetadata;
  }) => Promise<void>;
  getObject: (key: string) => StoredObject | undefined;
  failDeleteForKey: (key: string) => void;
  clear: () => void;
};

export const createInMemoryStorageProvider = (
  options: {
    bucket?: string;
    uploadTtlSeconds?: number;
    downloadTtlSeconds?: number;
    maxBytes?: number;
  } = {},
): InMemoryStorageProvider => {
  const objects = new Map<string, StoredObject>();
  const deleteFailures = new Set<string>();
  const bucket = options.bucket ?? "test-bucket";

  const provider: InMemoryStorageProvider = {
    provider: "s3",
    bucket,
    isConfigured: true,
    uploadTtlSeconds: options.uploadTtlSeconds ?? 600,
    downloadTtlSeconds: options.downloadTtlSeconds ?? 900,
    maxBytes: options.maxBytes ?? 5_242_880,

    createPresignedPutUrl: async (
      input: CreatePresignedPutUrlInput,
    ): Promise<CreatePresignedPutUrlResult> => ({
      url: `https://storage.test/${encodeURIComponent(input.key)}`,
      method: "PUT",
      headers: [
        { name: "Content-Type", value: input.contentType },
        ...Object.entries(input.metadata).map(([name, value]) => ({
          name: `x-amz-meta-${name}`,
          value,
        })),
      ],
      expiresAt: new Date(Date.now() + input.expiresIn * 1000),
    }),

    createPresignedGetUrl: async (
      input: CreatePresignedGetUrlInput,
    ): Promise<CreatePresignedGetUrlResult> => ({
      url: `https://storage.test/read/${encodeURIComponent(input.key)}`,
      expiresAt: new Date(Date.now() + provider.downloadTtlSeconds * 1000),
    }),

    headObject: async ({ key }): Promise<HeadObjectResult> => {
      const object = objects.get(key);
      if (!object) return { exists: false };
      return {
        exists: true,
        contentLength: object.body.byteLength,
        contentType: object.contentType,
        metadata: object.metadata,
      };
    },

    getObjectStream: async ({ key, range }) => {
      const object = objects.get(key);
      if (!object) {
        return Readable.from(Buffer.alloc(0));
      }
      const body = range
        ? object.body.subarray(range.start, range.end + 1)
        : object.body;
      return Readable.from(body);
    },

    deleteObject: async ({ key }): Promise<void> => {
      if (deleteFailures.has(key)) throw new Error("delete failed");
      objects.delete(key);
    },

    putObject: async ({ key, body, contentType, metadata = {} }) => {
      objects.set(key, {
        body: Buffer.isBuffer(body) ? body : Buffer.from(body),
        contentType,
        metadata: normalizeMetadata(metadata),
      });
    },

    getObject: (key: string) => objects.get(key),

    failDeleteForKey: (key: string) => {
      deleteFailures.add(key);
    },

    clear: () => {
      objects.clear();
      deleteFailures.clear();
    },
  };

  return provider;
};

export const pngBytes = (): Buffer =>
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
    "base64",
  );

const normalizeMetadata = (metadata: StorageMetadata): StorageMetadata =>
  Object.fromEntries(
    Object.entries(metadata).map(([key, value]) => [key.toLowerCase(), value]),
  );
