import { describe, expect, it } from "vitest";
import { parseInput } from "@/core/errors/validation";
import {
  createFileUploadInputSchema,
  fileExtensionForMimeType,
  normalizeFileName,
  toDbFileKind,
} from "./validation";

describe("fileExtensionForMimeType", () => {
  it("maps each allowed MIME type to its key extension", () => {
    expect(fileExtensionForMimeType("image/png")).toBe("png");
    expect(fileExtensionForMimeType("image/jpeg")).toBe("jpg");
    expect(fileExtensionForMimeType("image/webp")).toBe("webp");
  });
});

describe("file upload validation helpers", () => {
  it("maps GraphQL file kinds to persisted file kinds", () => {
    expect(toDbFileKind("WORKSPACE_LOGO")).toBe("workspace_logo");
    expect(toDbFileKind("EVENT_IMAGE")).toBe("event_image");
    expect(toDbFileKind("USER_AVATAR")).toBe("user_avatar");
  });

  it("normalizes filenames to trimmed basenames only", () => {
    expect(normalizeFileName(" /tmp/uploads/logo.png ")).toBe("logo.png");
    expect(normalizeFileName("C:\\fakepath\\avatar.webp")).toBe("avatar.webp");
  });

  it("enforces kind-specific id shape and global size/content-type checks", () => {
    const schema = createFileUploadInputSchema(100);

    expect(() =>
      parseInput(schema, {
        kind: "WORKSPACE_LOGO",
        workspaceId: "workspace-1",
        name: "logo.png",
        contentType: "image/png",
        sizeBytes: 99,
      }),
    ).not.toThrow();

    expect(() =>
      parseInput(schema, {
        kind: "EVENT_IMAGE",
        workspaceId: "workspace-1",
        name: "event.png",
        contentType: "image/png",
        sizeBytes: 99,
      }),
    ).toThrow("Invalid input");

    expect(() =>
      parseInput(schema, {
        kind: "USER_AVATAR",
        name: "avatar.gif",
        contentType: "image/gif",
        sizeBytes: 101,
      }),
    ).toThrow("Invalid input");
  });
});
