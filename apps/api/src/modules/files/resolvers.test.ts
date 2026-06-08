import { logger } from "@runsheet/observability";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StorageProvider } from "@/core/storage/storage.types";
import type { FileParent } from "./mapper";
import { fileTypeResolvers } from "./resolvers";

vi.mock("@runsheet/observability", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@runsheet/observability")>()),
  logger: {
    warn: vi.fn(),
  },
}));

const file = {
  id: "file-1",
  workspaceId: "workspace-1",
  eventId: null,
  userId: null,
  kind: "WORKSPACE_LOGO",
  status: "UPLOADED",
  storageProvider: "s3",
  bucket: "bucket",
  storageKey: "workspaces/workspace-1/logos/file-1/private-key",
  name: "logo.png",
  mimeType: "image/png",
  sizeBytes: 68,
  uploadedBy: "user-1",
  uploadExpiresAt: new Date("2026-05-01T00:15:00.000Z"),
  completedAt: new Date("2026-05-01T00:00:00.000Z"),
  deletedAt: null,
  storageDeletedAt: null,
  createdAt: new Date("2026-05-01T00:00:00.000Z"),
  updatedAt: new Date("2026-05-01T00:00:00.000Z"),
} satisfies FileParent;

const callFileUrlResolver = fileTypeResolvers.File.url as unknown as (
  parent: FileParent,
  args: unknown,
  ctx: { storage: StorageProvider },
  info: never,
) => Promise<string | null>;

const callFileUrlExpiresAtResolver = fileTypeResolvers.File
  .urlExpiresAt as unknown as (
  parent: FileParent,
  args: unknown,
  ctx: { storage: StorageProvider },
  info: never,
) => Promise<Date | null>;

describe("File resolvers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the signed download url and matching expiry", async () => {
    const storage = createStorage();
    const expiresAt = new Date("2026-05-01T00:15:00.000Z");
    storage.createPresignedGetUrl.mockResolvedValue({
      url: "https://storage.test/read/file-1",
      expiresAt,
    });

    await expect(
      callFileUrlResolver(file, {}, { storage }, {} as never),
    ).resolves.toBe("https://storage.test/read/file-1");
    await expect(
      callFileUrlExpiresAtResolver(file, {}, { storage }, {} as never),
    ).resolves.toBe(expiresAt);
    expect(storage.createPresignedGetUrl).toHaveBeenCalledTimes(1);
  });

  it("returns null for both fields and logs without storage key when signing fails", async () => {
    const storage = createStorage();
    storage.createPresignedGetUrl.mockRejectedValue(new Error("storage down"));

    await expect(
      callFileUrlResolver(file, {}, { storage }, {} as never),
    ).resolves.toBeNull();
    await expect(
      callFileUrlExpiresAtResolver(file, {}, { storage }, {} as never),
    ).resolves.toBeNull();

    const payload = vi.mocked(logger.warn).mock.calls[0]?.[0];
    expect(payload).toMatchObject({
      file_id: file.id,
      kind: file.kind,
      status: file.status,
      msg: "files.presigned_download_url_failed",
    });
    expect(storage.createPresignedGetUrl).toHaveBeenCalledTimes(1);
    expect(logger.warn).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(payload)).not.toContain("storageKey");
    expect(JSON.stringify(payload)).not.toContain(file.storageKey);
  });
});

const createStorage = () =>
  ({
    provider: "s3",
    bucket: "bucket",
    isConfigured: true,
    uploadTtlSeconds: 900,
    downloadTtlSeconds: 900,
    maxBytes: 1_000_000,
    createPresignedPutUrl: vi.fn(),
    createPresignedGetUrl: vi.fn(),
    headObject: vi.fn(),
    getObjectStream: vi.fn(),
    putObject: vi.fn(),
    deleteObject: vi.fn(),
  }) satisfies StorageProvider;
