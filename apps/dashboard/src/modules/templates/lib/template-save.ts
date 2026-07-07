import {
  type BlockNode,
  getTemplateDefinition,
  type TemplateDocument,
  type TemplateType,
  validateAgainstTemplateDefinition,
} from "@runsheet/validation";

/** Whether a template type carries an email subject (email types only). */
export const templateSupportsSubject = (type: TemplateType): boolean =>
  getTemplateDefinition(type).supportsSubject;

/**
 * Normalizes the subject for persistence: trimmed for email types, `null` for
 * page/portal types (mirrors the backend's normalization). Empty/whitespace
 * email subjects collapse to `null` (the save validator rejects those).
 */
export const resolveSubjectForSave = (
  type: TemplateType,
  raw: string,
): string | null => {
  if (!templateSupportsSubject(type)) return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
};

export type TemplateSaveValidation =
  | { ok: true; content: TemplateDocument; subject: string | null }
  | { ok: false; reason: "subject" }
  | { ok: false; reason: "content"; message: string };

const isEmptyParagraph = (node: BlockNode): boolean =>
  node.type === "paragraph" && (node.content?.length ?? 0) === 0;

const trimTrailingEmptyParagraphs = (content: BlockNode[]): BlockNode[] => {
  let end = content.length;
  while (end > 0) {
    const last = content[end - 1];
    if (!last || !isEmptyParagraph(last)) break;
    end -= 1;
  }
  return end === content.length ? content : content.slice(0, end);
};

const stripEditorTrailingParagraphs = (
  document: TemplateDocument,
): TemplateDocument => {
  let changed = false;
  const content = document.content.map((node) => {
    if (node.type !== "section") return node;
    const nextContent = trimTrailingEmptyParagraphs(node.content);
    if (nextContent === node.content) return node;
    changed = true;
    return { ...node, content: nextContent };
  });
  return changed ? { ...document, content } : document;
};

/**
 * Client-side pre-save validation mirroring the Phase 2B backend contract: email
 * types require a non-empty subject, and content must satisfy the template
 * definition (structure + per-type allow-lists + required blocks). The backend
 * remains the source of truth; this avoids a doomed round-trip and surfaces a
 * fast, specific error.
 */
export const validateTemplateForSave = (args: {
  type: TemplateType;
  rawSubject: string;
  content: TemplateDocument;
}): TemplateSaveValidation => {
  const subject = resolveSubjectForSave(args.type, args.rawSubject);
  if (templateSupportsSubject(args.type) && subject === null) {
    return { ok: false, reason: "subject" };
  }
  const content = stripEditorTrailingParagraphs(args.content);
  const result = validateAgainstTemplateDefinition(content, args.type);
  if (!result.success) {
    return { ok: false, reason: "content", message: result.error.message };
  }
  return { ok: true, content: result.document, subject };
};
