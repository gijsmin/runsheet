import { describe, expect, it } from "vitest";
import { parseInput } from "@/core/errors/validation";
import {
  createFileUploadInputSchema,
  fileExtensionForMimeType,
  isAllowedFileMimeTypeForKind,
  normalizeFileName,
  toDbFileKind,
} from "./validation";

describe("fileExtensionForMimeType", () => {
  it("maps each allowed MIME type to its key extension", () => {
    expect(fileExtensionForMimeType("image/png")).toBe("png");
    expect(fileExtensionForMimeType("image/jpeg")).toBe("jpg");
    expect(fileExtensionForMimeType("image/webp")).toBe("webp");
    expect(fileExtensionForMimeType("application/pdf")).toBe("pdf");
    expect(
      fileExtensionForMimeType(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
    ).toBe("docx");
    expect(
      fileExtensionForMimeType(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ),
    ).toBe("xlsx");
    expect(
      fileExtensionForMimeType(
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      ),
    ).toBe("pptx");
    expect(
      fileExtensionForMimeType("application/vnd.oasis.opendocument.text"),
    ).toBe("odt");
    expect(
      fileExtensionForMimeType(
        "application/vnd.oasis.opendocument.spreadsheet",
      ),
    ).toBe("ods");
    expect(
      fileExtensionForMimeType(
        "application/vnd.oasis.opendocument.presentation",
      ),
    ).toBe("odp");
    expect(fileExtensionForMimeType("text/calendar")).toBe("ics");
  });
});

describe("isAllowedFileMimeTypeForKind", () => {
  it("keeps avatars, logos, and event images image-only", () => {
    expect(isAllowedFileMimeTypeForKind("workspace_logo", "image/png")).toBe(
      true,
    );
    expect(isAllowedFileMimeTypeForKind("event_image", "application/pdf")).toBe(
      false,
    );
    expect(isAllowedFileMimeTypeForKind("user_avatar", "text/calendar")).toBe(
      false,
    );
  });

  it("allows public-safe event documents only for template media", () => {
    expect(
      isAllowedFileMimeTypeForKind("template_media", "application/pdf"),
    ).toBe(true);
    expect(
      isAllowedFileMimeTypeForKind(
        "template_media",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ),
    ).toBe(true);
    expect(
      isAllowedFileMimeTypeForKind("template_media", "application/zip"),
    ).toBe(false);
    expect(
      isAllowedFileMimeTypeForKind(
        "template_media",
        "application/vnd.ms-word.document.macroenabled.12",
      ),
    ).toBe(false);
  });
});

describe("file upload validation helpers", () => {
  it("maps GraphQL file kinds to persisted file kinds", () => {
    expect(toDbFileKind("WORKSPACE_LOGO")).toBe("workspace_logo");
    expect(toDbFileKind("EVENT_IMAGE")).toBe("event_image");
    expect(toDbFileKind("USER_AVATAR")).toBe("user_avatar");
    expect(toDbFileKind("TEMPLATE_MEDIA")).toBe("template_media");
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

  it("allows document uploads for template media and rejects non-template documents", () => {
    const schema = createFileUploadInputSchema(1_000_000);

    expect(() =>
      parseInput(schema, {
        kind: "TEMPLATE_MEDIA",
        eventId: "event-1",
        name: "briefing-pack.pdf",
        contentType: "application/pdf",
        sizeBytes: 99,
      }),
    ).not.toThrow();

    expect(() =>
      parseInput(schema, {
        kind: "EVENT_IMAGE",
        eventId: "event-1",
        name: "briefing-pack.pdf",
        contentType: "application/pdf",
        sizeBytes: 99,
      }),
    ).toThrow("Invalid input");
  });

  it("rejects extension/content-type mismatches and blocked document families", () => {
    const schema = createFileUploadInputSchema(1_000_000);
    const input = {
      kind: "TEMPLATE_MEDIA",
      eventId: "event-1",
      name: "briefing-pack.pdf",
      contentType: "application/pdf",
      sizeBytes: 99,
    };

    expect(() =>
      parseInput(schema, { ...input, name: "briefing-pack.docx" }),
    ).toThrow("Invalid input");
    expect(() =>
      parseInput(schema, {
        ...input,
        name: "briefing-pack.zip",
        contentType: "application/zip",
      }),
    ).toThrow("Invalid input");
    expect(() =>
      parseInput(schema, {
        ...input,
        name: "briefing-pack.docm",
        contentType: "application/vnd.ms-word.document.macroenabled.12",
      }),
    ).toThrow("Invalid input");
    expect(() =>
      parseInput(schema, {
        ...input,
        name: "briefing-pack.doc",
        contentType: "application/msword",
      }),
    ).toThrow("Invalid input");
    expect(() =>
      parseInput(schema, {
        ...input,
        name: "map.svg",
        contentType: "image/svg+xml",
      }),
    ).toThrow("Invalid input");
  });
});
