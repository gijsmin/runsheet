import { describe, expect, it } from "vitest";
import {
  calloutInsertContent,
  dividerInsertContent,
  fileDownloadInsertContent,
  getRichTextBlockType,
  imageInsertContent,
  variableInsertContent,
} from "./inline-rich-text-toolbar";

describe("getRichTextBlockType", () => {
  it("prefers the active heading before falling back to paragraph", () => {
    expect(getRichTextBlockType({ heading2: true, heading3: false })).toBe(
      "h2",
    );
    expect(getRichTextBlockType({ heading2: false, heading3: true })).toBe(
      "h3",
    );
    expect(getRichTextBlockType({ heading2: false, heading3: false })).toBe(
      "paragraph",
    );
  });
});

describe("insert payloads", () => {
  it("builds image insert content from the upload result", () => {
    expect(
      imageInsertContent("map.png", {
        id: "file_1",
        url: "blob:http://localhost/file_1",
      }),
    ).toEqual({
      type: "image",
      attrs: {
        fileId: "file_1",
        filename: "map.png",
        previewUrl: "blob:http://localhost/file_1",
      },
    });
    expect(imageInsertContent("map.png", { id: "file_1" }).attrs).toEqual({
      fileId: "file_1",
      filename: "map.png",
      previewUrl: null,
    });
  });

  it("builds file-download insert content from the upload result", () => {
    expect(
      fileDownloadInsertContent("Travel & site map.pdf", {
        id: "file_2",
        url: "blob:http://localhost/file_2",
        name: "Travel & site map.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1_234_567,
      }),
    ).toEqual({
      type: "file_download",
      attrs: {
        fileId: "file_2",
        label: "Travel & site map.pdf",
        previewUrl: "blob:http://localhost/file_2",
        filename: "Travel & site map.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1_234_567,
      },
    });
  });

  it("builds variable insert content from the picked entry", () => {
    expect(
      variableInsertContent({ scope: "attendee", key: "firstName" }),
    ).toEqual({
      type: "variable",
      attrs: { scope: "attendee", key: "firstName" },
    });
  });

  it("builds divider insert content", () => {
    expect(dividerInsertContent()).toEqual({ type: "divider" });
  });

  it("builds alert insert content with editable title and body", () => {
    expect(calloutInsertContent("danger")).toEqual({
      type: "callout",
      attrs: { tone: "danger" },
      content: [
        {
          type: "heading",
          attrs: { level: 3 },
          content: [{ type: "text", text: "Alert title" }],
        },
        {
          type: "paragraph",
          content: [{ type: "text", text: "Alert description" }],
        },
      ],
    });
  });
});
