import type { TemplateDocument } from "@runsheet/validation";
import type { JSONContent } from "@tiptap/core";

/**
 * Loads a persisted `TemplateDocument` into Tiptap. The node shapes mirror
 * ProseMirror JSON, so this only drops the document `version` wrapper.
 */
export const templateDocumentToTiptapDoc = (
  document: TemplateDocument,
): JSONContent => ({
  type: "doc",
  content: document.content as unknown as JSONContent[],
});
