import { describe, expect, it, vi } from "vitest";
import type { StorageProvider } from "@/core/storage/storage.types";
import type { FileParent } from "./mapper";
import { fileTypeResolvers } from "./resolvers";

const file = {
  id: "file-1",
  workspaceId: "workspace-1",
  eventId: null,
  userId: null,
  // GraphQL (uppercase) enum — the resolver must map it to the DB kind before
  // the public/private check, or every public file would silently lose its URL.
  kind: "WORKSPACE_LOGO",
  status: "UPLOADED",
  storageProvider: "s3",
  bucket: "bucket",
  storageKey: "file-1.png",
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
) => string | null;

describe("File.url resolver", () => {
  it("returns the stable public url for an uploaded, public-safe file", () => {
    const storage = createStorage({ publicBaseUrl: "https://files.test" });

    expect(callFileUrlResolver(file, {}, { storage }, {} as never)).toBe(
      "https://files.test/file-1.png",
    );
    expect(storage.getPublicUrl).toHaveBeenCalledWith("file-1.png");
  });

  it("returns null when no public base url is configured (no signed fallback)", () => {
    const storage = createStorage({ publicBaseUrl: null });

    expect(callFileUrlResolver(file, {}, { storage }, {} as never)).toBeNull();
  });

  it("returns null for a pending or deleted file without building a url", () => {
    const storage = createStorage({ publicBaseUrl: "https://files.test" });

    expect(
      callFileUrlResolver(
        { ...file, status: "PENDING" },
        {},
        { storage },
        {} as never,
      ),
    ).toBeNull();
    expect(
      callFileUrlResolver(
        { ...file, deletedAt: new Date() },
        {},
        { storage },
        {} as never,
      ),
    ).toBeNull();
    expect(storage.getPublicUrl).not.toHaveBeenCalled();
  });
});

const createStorage = (opts: { publicBaseUrl: string | null }) =>
  ({
    provider: "s3",
    bucket: "bucket",
    isConfigured: true,
    uploadTtlSeconds: 900,
    maxBytes: 1_000_000,
    publicBaseUrl: opts.publicBaseUrl,
    getPublicUrl: vi.fn((key: string) =>
      opts.publicBaseUrl ? `${opts.publicBaseUrl}/${key}` : null,
    ),
    createPresignedPutUrl: vi.fn(),
    headObject: vi.fn(),
    getObjectStream: vi.fn(),
    putObject: vi.fn(),
    deleteObject: vi.fn(),
  }) satisfies StorageProvider;
