import { Readable } from "node:stream";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
  NotFound,
  PutObjectCommand,
  S3Client,
  type S3ClientConfig,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import {
  FILE_DOWNLOAD_TTL_SECONDS,
  FILE_MAX_BYTES,
  FILE_UPLOAD_TTL_SECONDS,
} from "./constants";
import type {
  CreatePresignedGetUrlInput,
  CreatePresignedGetUrlResult,
  CreatePresignedPutUrlInput,
  CreatePresignedPutUrlResult,
  HeadObjectResult,
  StorageConfig,
  StorageHeader,
  StorageProvider,
} from "./storage.types";
import { StorageObjectNotFoundError } from "./storage.types";

type S3ProviderConfig = StorageConfig & {
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
};

/** Creates an AWS SDK v3 S3-compatible storage provider. */
export const createS3StorageProvider = (
  config: S3ProviderConfig,
): StorageProvider => {
  const clientConfig: S3ClientConfig = {
    region: config.region,
    forcePathStyle: config.forcePathStyle,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
    // AWS SDK v3.729+ enables flexible-checksums by default, signing an
    // x-amz-sdk-checksum-algorithm header into presigned PUT URLs that
    // browsers do not send. That fails SignatureDoesNotMatch against
    // S3-compatible backends (S3Proxy, MinIO, R2). Restrict checksumming
    // to APIs that explicitly require it.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  };
  if (config.endpoint) clientConfig.endpoint = config.endpoint;

  const client = new S3Client(clientConfig);

  return {
    provider: "s3",
    bucket: config.bucket,
    isConfigured: true,
    uploadTtlSeconds: FILE_UPLOAD_TTL_SECONDS,
    downloadTtlSeconds: FILE_DOWNLOAD_TTL_SECONDS,
    maxBytes: FILE_MAX_BYTES,

    createPresignedPutUrl: async (
      input: CreatePresignedPutUrlInput,
    ): Promise<CreatePresignedPutUrlResult> => {
      const expiresAt = expiresAtFromSeconds(input.expiresIn);
      const headers = buildPutHeaders(input);
      const command = new PutObjectCommand({
        Bucket: config.bucket,
        Key: input.key,
        ContentType: input.contentType,
        Metadata: input.metadata,
      });
      const url = await getSignedUrl(client, command, {
        expiresIn: input.expiresIn,
      });

      return { url, method: "PUT", headers, expiresAt };
    },

    createPresignedGetUrl: async (
      input: CreatePresignedGetUrlInput,
    ): Promise<CreatePresignedGetUrlResult> => {
      const expiresAt = expiresAtFromSeconds(input.expiresIn);
      const command = new GetObjectCommand({
        Bucket: config.bucket,
        Key: input.key,
      });
      const url = await getSignedUrl(client, command, {
        expiresIn: input.expiresIn,
      });
      return { url, expiresAt };
    },

    headObject: async ({ key }): Promise<HeadObjectResult> => {
      try {
        const result = await client.send(
          new HeadObjectCommand({ Bucket: config.bucket, Key: key }),
        );
        return {
          exists: true,
          contentLength: result.ContentLength,
          contentType: result.ContentType,
          metadata: normalizeMetadata(result.Metadata),
        };
      } catch (err) {
        if (isNotFoundError(err)) return { exists: false };
        throw err;
      }
    },

    getObjectStream: async ({ key, range }) => {
      try {
        const result = await client.send(
          new GetObjectCommand({
            Bucket: config.bucket,
            Key: key,
            Range: range ? `bytes=${range.start}-${range.end}` : undefined,
          }),
        );
        if (!result.Body) throw new StorageObjectNotFoundError();
        return Readable.from(result.Body as AsyncIterable<Uint8Array>);
      } catch (err) {
        if (isNotFoundError(err)) throw new StorageObjectNotFoundError();
        throw err;
      }
    },

    putObject: async ({ key, body, contentType, metadata = {} }) => {
      await client.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          Metadata: metadata,
        }),
      );
    },

    deleteObject: async ({ key }): Promise<void> => {
      try {
        await client.send(
          new DeleteObjectCommand({ Bucket: config.bucket, Key: key }),
        );
      } catch (err) {
        if (isNotFoundError(err)) return;
        throw err;
      }
    },
  };
};

const expiresAtFromSeconds = (seconds: number): Date =>
  new Date(Date.now() + seconds * 1000);

// The SDK hoists x-amz-meta-* into the presigned URL as query parameters;
// they must NOT also be sent as headers, or strict S3-compatible backends
// (S3Proxy, MinIO) reject the request because the extra x-amz-* headers
// are not part of SignedHeaders. Only Content-Type travels with the body.
const buildPutHeaders = (
  input: CreatePresignedPutUrlInput,
): StorageHeader[] => [{ name: "Content-Type", value: input.contentType }];

const normalizeMetadata = (
  metadata: Record<string, string> | undefined,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(metadata ?? {}).map(([key, value]) => [
      key.toLowerCase(),
      value,
    ]),
  );

const isNotFoundError = (err: unknown): boolean => {
  if (err instanceof NoSuchKey || err instanceof NotFound) return true;
  if (typeof err !== "object" || err === null) return false;
  const candidate = err as {
    name?: string;
    $metadata?: { httpStatusCode?: number };
  };
  return (
    candidate.name === "NoSuchKey" ||
    candidate.name === "NotFound" ||
    candidate.$metadata?.httpStatusCode === 404
  );
};
