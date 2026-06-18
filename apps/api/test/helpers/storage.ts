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

/** Minimal valid JPEG header (SOI + JFIF APP0) — detected as image/jpeg. */
export const jpegBytes = (): Buffer =>
  Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
  ]);

/** Minimal RIFF/WEBP container header — detected as image/webp. */
export const webpBytes = (): Buffer =>
  Buffer.concat([
    Buffer.from("RIFF"),
    Buffer.from([0x1a, 0x00, 0x00, 0x00]),
    Buffer.from("WEBP"),
    Buffer.from("VP8 "),
    Buffer.from([0x0e, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]),
  ]);

/** GIF89a header — a real image type, but not in the avatar/file allow-list. */
export const gifBytes = (): Buffer =>
  Buffer.from([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00,
    0x00,
  ]);

/** SVG markup — text, not an allowed binary image type. */
export const svgBytes = (): Buffer =>
  Buffer.from(
    '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>',
    "utf8",
  );

const normalizeMetadata = (metadata: StorageMetadata): StorageMetadata =>
  Object.fromEntries(
    Object.entries(metadata).map(([key, value]) => [key.toLowerCase(), value]),
  );
