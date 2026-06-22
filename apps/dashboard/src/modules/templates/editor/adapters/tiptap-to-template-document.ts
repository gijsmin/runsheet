import type { JSONContent } from "@tiptap/core";
import {
  parseTemplateDocument,
  type TemplateDocument,
  TEMPLATE_DOCUMENT_VERSION,
  type TemplateType,
  validateTemplateContent,
} from "@runsheet/validation";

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

export type TiptapToDocumentResult = {
  document: TemplateDocument;
  valid: boolean;
  error?: string;
};

/**
 * Narrows Tiptap JSON to a strict `TemplateDocument`. Every save passes through
 * `validateTemplateContent` — raw Tiptap JSON is never emitted. On validation
 * failure, returns a best-effort structurally-valid document plus the error.
 */
export const tiptapDocToTemplateDocument = (
  json: JSONContent,
  templateType: TemplateType,
): TiptapToDocumentResult => {
  const candidate = stripNulls({
    type: "doc",
    version: TEMPLATE_DOCUMENT_VERSION,
    content: json.content ?? [],
  });
  const result = validateTemplateContent(candidate, templateType);
  if (result.success) {
    return { document: result.document, valid: true };
  }
  return {
    document: parseTemplateDocument(candidate),
    valid: false,
    error: result.error.message,
  };
};
