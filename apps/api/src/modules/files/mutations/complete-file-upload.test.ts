import type { File } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { completeFileUploadResolver } from "./complete-file-upload";

const callCompleteFileUploadResolver =
  completeFileUploadResolver as unknown as (
    parent: unknown,
    args: { fileId: string },
    ctx: unknown,
    info: never,
  ) => Promise<unknown>;

vi.mock("@runsheet/observability", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@runsheet/observability")>()),
  logger: {
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

const file = {
  id: "file-1",
  workspaceId: "workspace-1",
  eventId: null,
  userId: null,
  kind: "workspace_logo",
  status: "pending",
  storageProvider: "s3",
  bucket: "bucket",
  storageKey: "workspaces/workspace-1/logos/file-1/private-key",
  name: "logo.png",
  mimeType: "image/png",
  sizeBytes: 68,
  uploadedBy: "user-1",
  uploadExpiresAt: new Date(Date.now() + 60_000),
  completedAt: null,
  deletedAt: null,
  storageDeletedAt: null,
  createdAt: new Date("2026-05-01T00:00:00.000Z"),
  updatedAt: new Date("2026-05-01T00:00:00.000Z"),
} satisfies File;

const createCtx = (storageError: unknown) => {
  const markFailed = vi.fn();
  return {
    user: { id: "user-1" },
    session: { id: "session-1", userId: "user-1", expiresAt: new Date() },
    repos: {
      files: {
        findById: vi.fn().mockResolvedValue(file),
        markFailed,
      },
      workspaces: {
        findById: vi.fn().mockResolvedValue({
          id: file.workspaceId,
          deactivatedAt: null,
        }),
      },
    },
    storage: {
      headObject: vi.fn().mockRejectedValue(storageError),
    },
  };
};

describe("completeFileUploadResolver", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not log storage keys for validation failures", async () => {
    const ctx = createCtx(
      new ApiError("FILE_UPLOAD_FAILED", "File upload validation failed"),
    );

    await expect(
      callCompleteFileUploadResolver({}, { fileId: file.id }, ctx, {} as never),
    ).rejects.toMatchObject({ code: "FILE_UPLOAD_FAILED" });

    expect(ctx.repos.files.markFailed).toHaveBeenCalledWith(file.id);
    const payload = vi.mocked(logger.warn).mock.calls[0]?.[0];
    expect(payload).toMatchObject({
      file_id: file.id,
      kind: file.kind,
      msg: "files.complete_upload_validation_failed",
    });
    expect(JSON.stringify(payload)).not.toContain("storage");
    expect(JSON.stringify(payload)).not.toContain(file.storageKey);
  });

  it("keeps uploads retryable when storage verification fails unexpectedly", async () => {
    const ctx = createCtx(new Error("storage unavailable"));

    await expect(
      callCompleteFileUploadResolver({}, { fileId: file.id }, ctx, {} as never),
    ).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });

    expect(ctx.repos.files.markFailed).not.toHaveBeenCalled();
    const payload = vi.mocked(logger.error).mock.calls[0]?.[0];
    expect(payload).toMatchObject({
      file_id: file.id,
      kind: file.kind,
      msg: "files.complete_upload_storage_check_failed",
    });
    expect(JSON.stringify(payload)).not.toContain("storageKey");
    expect(JSON.stringify(payload)).not.toContain(file.storageKey);
  });
});
