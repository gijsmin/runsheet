import type { File } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import { assertFileExists, assertFileNotDeleted } from "./assertions";

const file = (patch: Partial<File> = {}): File =>
  ({
    id: "file_1",
    workspaceId: "workspace_1",
    eventId: null,
    userId: null,
    kind: "workspace_logo",
    storageProvider: "s3",
    bucket: "uploads",
    storageKey: "file_1",
    name: "logo.png",
    mimeType: "image/png",
    sizeBytes: 1024,
    status: "uploaded",
    uploadedBy: "user_1",
    uploadExpiresAt: new Date("2026-05-01T00:00:00.000Z"),
    completedAt: new Date("2026-05-01T00:00:00.000Z"),
    deletedAt: null,
    storageDeletedAt: null,
    createdAt: new Date("2026-05-01T00:00:00.000Z"),
    updatedAt: new Date("2026-05-01T00:00:00.000Z"),
    ...patch,
  }) as File;

describe("assertFileExists", () => {
  it("keeps file rows available to callers", () => {
    const value: File | null = file();

    assertFileExists(value);

    expect(value.id).toBe("file_1");
  });

  it("throws NOT_FOUND for missing file rows", () => {
    expect(() => assertFileExists(null)).toThrow(ApiError);
  });
});

describe("assertFileNotDeleted", () => {
  it("keeps non-deleted files available to callers", () => {
    const value = file();

    assertFileNotDeleted(value);

    expect(value.deletedAt).toBeNull();
  });

  it("throws FILE_ALREADY_DELETED for deleted files", () => {
    expect.assertions(1);

    try {
      assertFileNotDeleted(
        file({ deletedAt: new Date("2026-05-02T00:00:00.000Z") }),
      );
    } catch (err) {
      expect(err).toMatchObject({
        code: "FILE_ALREADY_DELETED",
        message: "File is already deleted",
      });
    }
  });
});
