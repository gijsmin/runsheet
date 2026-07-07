import type { BlockNode } from "@runsheet/validation";
import type { JSONContent } from "@tiptap/core";

/**
 * Round-trips a section body between strict `TemplateDocument` blocks and the
 * per-section Tiptap instance. Node shapes already mirror ProseMirror JSON, so
 * this is a thin narrow (drop Tiptap's `null` attrs) — never a whole-document
 * adapter, and never persists raw Tiptap JSON. Editor-local ids live on the
 * top-level `EditorBlock`, never inside this content.
 */

/** Kinds a section body may contain (mirrors content-validation): text-structural
 *  blocks plus divider lines, inline media, and alert callouts. */
const SECTION_BODY_KINDS: ReadonlySet<string> = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "divider",
  "image",
  "file_download",
  "callout",
]);

/** Deep-removes `null`-valued keys (Tiptap emits `null` for unset attrs). */
const stripNulls = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(stripNulls);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(
      value as Record<string, unknown>,
    )) {
      if (child === null) continue;
      out[key] = stripNulls(child);
    }
    return out;
  }
  return value;
};

const stripEditorOnlyMediaAttrs = (node: BlockNode): BlockNode => {
  if (node.type !== "image" && node.type !== "file_download") return node;
  const attrs = { ...node.attrs } as Record<string, unknown>;
  delete attrs.previewUrl;
  if (node.type === "file_download") {
    delete attrs.filename;
    delete attrs.mimeType;
    delete attrs.sizeBytes;
  }
  return { ...node, attrs } as BlockNode;
};

/** Seeds a per-section Tiptap doc; an empty body becomes a single paragraph. */
export const sectionContentToDoc = (content: BlockNode[]): JSONContent => ({
  type: "doc",
  content:
    content.length > 0
      ? (content as unknown as JSONContent[])
      : [{ type: "paragraph" }],
});

/**
 * Narrows the per-section editor's JSON back to section body blocks: strips
 * Tiptap `null` attrs and keeps only text-structural blocks (defensive — the
 * per-section extension set never produces others).
 */
export const docToSectionContent = (json: JSONContent): BlockNode[] => {
  const nodes = (json.content ?? []) as unknown[];
  return (stripNulls(nodes) as BlockNode[])
    .filter((node) => SECTION_BODY_KINDS.has(node.type))
    .map(stripEditorOnlyMediaAttrs);
};
