import { describe, expect, it } from "vitest";
import {
  contentTypeForTemplateUpload,
  formatTemplateFileMetadata,
  TEMPLATE_FILE_DOWNLOAD_ACCEPT,
  TEMPLATE_IMAGE_ACCEPT,
} from "./template-media-upload";

describe("contentTypeForTemplateUpload", () => {
  it("uses the browser-provided MIME type when it is specific", () => {
    expect(
      contentTypeForTemplateUpload({
        name: "map.png",
        type: "image/png",
      }),
    ).toBe("image/png");
  });

  it("falls back from empty or generic MIME types using the extension", () => {
    expect(
      contentTypeForTemplateUpload({
        name: "Travel & site map.PDF",
        type: "",
      }),
    ).toBe("application/pdf");
    expect(
      contentTypeForTemplateUpload({
        name: "Briefing.docx",
        type: "application/octet-stream",
      }),
    ).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    expect(
      contentTypeForTemplateUpload({
        name: "Schedule.xlsx",
        type: "application/vnd.ms-excel",
      }),
    ).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  });

  it("keeps unknown types unchanged so the API can reject them", () => {
    expect(contentTypeForTemplateUpload({ name: "bundle.zip", type: "" })).toBe(
      "",
    );
  });
});

describe("template upload accept lists", () => {
  it("keeps image and document pickers explicit", () => {
    expect(TEMPLATE_IMAGE_ACCEPT).toContain("image/png");
    expect(TEMPLATE_IMAGE_ACCEPT).toContain(".webp");
    expect(TEMPLATE_IMAGE_ACCEPT).not.toContain("image/svg+xml");
    expect(TEMPLATE_FILE_DOWNLOAD_ACCEPT).toContain(".pdf");
    expect(TEMPLATE_FILE_DOWNLOAD_ACCEPT).toContain(".ics");
    expect(TEMPLATE_FILE_DOWNLOAD_ACCEPT).not.toContain(".zip");
    expect(TEMPLATE_FILE_DOWNLOAD_ACCEPT).not.toContain(".docm");
  });
});

describe("formatTemplateFileMetadata", () => {
  it("formats renderer-style metadata for file rows", () => {
    expect(
      formatTemplateFileMetadata({
        name: "Travel & site map.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1_234_567,
      }),
    ).toBe("PDF · 1.2 MB");
  });
});
