import { describe, expect, it } from "vitest";
import {
  calloutInsertContent,
  getRichTextBlockType,
  INLINE_RICH_TEXT_CONTROLS,
  imageInsertContent,
  variableInsertContent,
} from "./inline-rich-text-toolbar";

describe("INLINE_RICH_TEXT_CONTROLS", () => {
  it("keeps the mark/list toolbar controls in rendered order", () => {
    expect(
      INLINE_RICH_TEXT_CONTROLS.map(({ id, labelKey, activeKey }) => ({
        id,
        labelKey,
        activeKey,
      })),
    ).toEqual([
      {
        id: "bold",
        labelKey: "templates.editor.toolbar.bold",
        activeKey: "bold",
      },
      {
        id: "italic",
        labelKey: "templates.editor.toolbar.italic",
        activeKey: "italic",
      },
      {
        id: "underline",
        labelKey: "templates.editor.toolbar.underline",
        activeKey: "underline",
      },
      {
        id: "bulletList",
        labelKey: "templates.editor.toolbar.bulletList",
        activeKey: "bulletList",
      },
      {
        id: "orderedList",
        labelKey: "templates.editor.toolbar.orderedList",
        activeKey: "orderedList",
      },
    ]);
  });
});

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

  it("builds variable insert content from the picked entry", () => {
    expect(
      variableInsertContent({ scope: "attendee", key: "firstName" }),
    ).toEqual({
      type: "variable",
      attrs: { scope: "attendee", key: "firstName" },
    });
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
