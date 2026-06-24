import {
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateDocument,
} from "@runsheet/validation";
import type { JSONContent } from "@tiptap/core";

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

/**
 * Narrows Tiptap JSON into the `TemplateDocument` envelope for the live editing
 * path: strips Tiptap's `null` attrs and wraps the content, WITHOUT full
 * validation. The editor's extension schema already constrains the node/mark
 * set, so this stays cheap on every keystroke; the full `validateTemplateContent`
 * gate runs once at save (`TemplateEditorForm`), never per keystroke, and raw
 * Tiptap JSON is never persisted.
 */
export const tiptapDocToTemplateDocument = (
  json: JSONContent,
): TemplateDocument =>
  stripNulls({
    type: "doc",
    version: TEMPLATE_DOCUMENT_VERSION,
    content: json.content ?? [],
  }) as TemplateDocument;
