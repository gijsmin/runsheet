import {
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
  const result = validateAgainstTemplateDefinition(args.content, args.type);
  if (!result.success) {
    return { ok: false, reason: "content", message: result.error.message };
  }
  return { ok: true, content: result.document, subject };
};
