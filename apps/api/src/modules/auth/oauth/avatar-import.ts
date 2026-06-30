import { randomUUID } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Readable } from "node:stream";
import type { FastifyBaseLogger } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { createStorageKey } from "@/core/storage/storage-key";
import { detectAllowedMimeType } from "@/modules/files/helpers/magic-bytes";
import { fileExtensionForMimeType } from "@/modules/files/helpers/validation";
import { hashProviderAccountIdForLog } from "./state";

const MAX_REDIRECTS = 3;
const ALLOWED_GOOGLE_AVATAR_HOSTS = new Set([
  "lh3.googleusercontent.com",
  "lh4.googleusercontent.com",
  "lh5.googleusercontent.com",
  "lh6.googleusercontent.com",
]);

export type AvatarImportRequest = {
  userId: string;
  providerAccountId: string;
  pictureUrl: string | null;
  logger: FastifyBaseLogger;
};

export const importGoogleAvatarBestEffort = async (
  appContext: AppContext,
  args: AvatarImportRequest,
): Promise<void> => {
  if (!args.pictureUrl || !appContext.storage.isConfigured) return;
  try {
    const user = await appContext.repos.users.findById(args.userId);
    if (!user || user.avatarFileId) return;

    const bytes = await fetchAvatarBytes(
      args.pictureUrl,
      appContext.storage.maxBytes,
    );
    const detectedMime = await detectAllowedMimeType(Readable.from(bytes));
    const fileId = randomUUID();
    const key = createStorageKey({
      fileId,
      extension: fileExtensionForMimeType(detectedMime),
    });
    const bucket = appContext.storage.bucket;
    if (!bucket) return;

    await appContext.storage.putObject({
      key,
      body: bytes,
      contentType: detectedMime,
      metadata: { "uploaded-by": args.userId, kind: "user_avatar" },
    });

    await appContext.db.transaction(async ({ repos }) => {
      const current = await repos.users.lockById(args.userId);
      if (!current || current.avatarFileId) return;
      await repos.files.insertPending({
        id: fileId,
        workspaceId: null,
        eventId: null,
        userId: args.userId,
        kind: "user_avatar",
        storageProvider: appContext.storage.provider,
        bucket,
        storageKey: key,
        name: "google-avatar",
        mimeType: null,
        sizeBytes: null,
        uploadedBy: args.userId,
        uploadExpiresAt: new Date(
          Date.now() + appContext.storage.uploadTtlSeconds * 1000,
        ),
      });
      await repos.files.markUploaded(fileId, {
        mimeType: detectedMime,
        sizeBytes: bytes.byteLength,
      });
      await repos.users.setAvatarFileId({
        id: args.userId,
        fileId,
      });
    });
  } catch (err) {
    args.logger.warn({
      event: "auth.oauth_avatar_import_failed",
      user_id: args.userId,
      provider: "google",
      reason_code: toAvatarFailureReason(err),
      provider_account_id_hash: hashProviderAccountIdForLog(
        args.providerAccountId,
      ),
      msg: "auth.oauth_avatar_import_failed",
    });
  }
};

const fetchAvatarBytes = async (
  rawUrl: string,
  maxBytes: number,
): Promise<Buffer> => {
  let current = assertAllowedAvatarUrl(rawUrl);
  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount++) {
    await assertUrlResolvesPublicly(current);
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(env.googleOAuth.avatarFetchTimeoutMs),
    });
    if (isRedirect(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new Error("redirect_without_location");
      current = assertAllowedAvatarUrl(new URL(location, current).toString());
      continue;
    }
    if (!response.ok) throw new Error("bad_status");

    const contentLength = response.headers.get("content-length");
    if (contentLength && Number(contentLength) > maxBytes) {
      throw new Error("content_length_too_large");
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("missing_body");
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) throw new Error("body_too_large");
      chunks.push(value);
    }
    if (total === 0) throw new Error("empty_body");
    return Buffer.concat(
      chunks.map((chunk) => Buffer.from(chunk)),
      total,
    );
  }
  throw new Error("too_many_redirects");
};

const assertAllowedAvatarUrl = (value: string): URL => {
  const url = new URL(value);
  if (url.protocol !== "https:") throw new Error("non_https");
  if (!ALLOWED_GOOGLE_AVATAR_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error("non_google_avatar_host");
  }
  return url;
};

const assertUrlResolvesPublicly = async (url: URL): Promise<void> => {
  if (isBlockedHostname(url.hostname)) throw new Error("blocked_hostname");
  const records = await lookup(url.hostname, { all: true, verbatim: true });
  if (records.length === 0) throw new Error("dns_empty");
  for (const record of records) {
    if (isPrivateAddress(record.address)) {
      throw new Error("private_address");
    }
  }
};

const isRedirect = (status: number): boolean =>
  status === 301 ||
  status === 302 ||
  status === 303 ||
  status === 307 ||
  status === 308;

const isBlockedHostname = (hostname: string): boolean => {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized.endsWith(".localhost") ||
    normalized === "0.0.0.0" ||
    normalized === "::"
  );
};

const isPrivateAddress = (address: string): boolean => {
  const family = isIP(address);
  if (family === 4) {
    return isBlockedIpv4Address(address);
  }
  if (family === 6) {
    const normalized = address.toLowerCase();
    const mappedIpv4 = readMappedIpv4Address(normalized);
    if (mappedIpv4) return isBlockedIpv4Address(mappedIpv4);
    const firstSegment = Number.parseInt(normalized.split(":")[0] ?? "0", 16);
    return (
      normalized === "::" ||
      normalized === "::1" ||
      (firstSegment & 0xfe00) === 0xfc00 ||
      (firstSegment & 0xffc0) === 0xfe80
    );
  }
  return true;
};

const isBlockedIpv4Address = (address: string): boolean => {
  const [a = 0, b = 0, c = 0] = address.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
};

const readMappedIpv4Address = (address: string): string | null => {
  const dotted = address.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (dotted) return dotted[1] ?? null;

  const hex = address.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (!hex) return null;
  const high = Number.parseInt(hex[1] ?? "", 16);
  const low = Number.parseInt(hex[2] ?? "", 16);
  if (!Number.isFinite(high) || !Number.isFinite(low)) return null;
  return `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;
};

const toAvatarFailureReason = (err: unknown): string => {
  if (err instanceof Error && err.message) return err.message.slice(0, 80);
  return "unknown";
};
