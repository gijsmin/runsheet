import type { CalloutTone } from "@runsheet/validation";
import type { JSONContent } from "@tiptap/core";

const RICH_TEXT_BLOCK_TYPES = ["paragraph", "h2", "h3"] as const;

export type RichTextBlockType = (typeof RICH_TEXT_BLOCK_TYPES)[number];

export const INLINE_RICH_TEXT_CONTROLS = [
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
] as const;

export type InlineRichTextControlId =
  (typeof INLINE_RICH_TEXT_CONTROLS)[number]["id"];

export type RichTextHeadingState = {
  heading2: boolean;
  heading3: boolean;
};

export const getRichTextBlockType = ({
  heading2,
  heading3,
}: RichTextHeadingState): RichTextBlockType =>
  heading2 ? "h2" : heading3 ? "h3" : "paragraph";

export const imageInsertContent = (
  filename: string,
  uploaded: { id: string; url?: string | null | undefined },
): JSONContent => ({
  type: "image",
  attrs: {
    fileId: uploaded.id,
    filename,
    previewUrl: typeof uploaded.url === "string" ? uploaded.url : null,
  },
});

export const fileDownloadInsertContent = (
  filename: string,
  uploaded: {
    id: string;
    name?: string | null | undefined;
    mimeType?: string | null | undefined;
    sizeBytes?: number | null | undefined;
    url?: string | null | undefined;
  },
): JSONContent => {
  const label = (uploaded.name ?? filename).trim() || filename;
  return {
    type: "file_download",
    attrs: {
      fileId: uploaded.id,
      label,
      previewUrl: typeof uploaded.url === "string" ? uploaded.url : null,
      filename: label,
      mimeType: uploaded.mimeType ?? null,
      sizeBytes: uploaded.sizeBytes ?? null,
    },
  };
};

export const calloutInsertContent = (tone: CalloutTone): JSONContent => ({
  type: "callout",
  attrs: { tone },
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

/** Builds the rich-text line node inserted by the section toolbar. */
export const dividerInsertContent = (): JSONContent => ({ type: "divider" });

export const variableInsertContent = ({
  scope,
  key,
}: {
  scope: string;
  key: string;
}): JSONContent => ({
  type: "variable",
  attrs: { scope, key },
});
