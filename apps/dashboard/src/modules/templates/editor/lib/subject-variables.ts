import {
  resolveVariableLabel,
  type VariableScopeGroup,
} from "../registries/template-variable-catalog";

/**
 * The email subject persists as a plain string with `{{ scope.key }}` variable
 * placeholders (NOT a `TemplateDocument`). These helpers format and parse those
 * tokens for the subject card — the parse mirrors the API subject resolver
 * (`apps/api/.../render/resolve-subject.ts`) so the editor preview recognises
 * exactly what the renderer will substitute.
 */

export type SubjectSegment =
  | { type: "text"; text: string }
  | { type: "variable"; token: string; label: string };

/** The `{{ scope.key }}` token for a variable (spaces match the resolver's trim). */
export const formatSubjectVariable = (scope: string, key: string): string =>
  `{{ ${scope}.${key} }}`;

const CUSTOM_FIELD_PREFIX = "attendee.customField.";

/** Parses a placeholder body into a `{scope, key}` ref (mirrors the resolver). */
const parseRef = (raw: string): { scope: string; key: string } | null => {
  const token = raw.trim();
  if (token.startsWith(CUSTOM_FIELD_PREFIX)) {
    const key = token.slice(CUSTOM_FIELD_PREFIX.length);
    return key.length > 0 ? { scope: "attendee.customField", key } : null;
  }
  const dot = token.indexOf(".");
  if (dot <= 0 || dot === token.length - 1) return null;
  return { scope: token.slice(0, dot), key: token.slice(dot + 1) };
};

/**
 * Splits a subject string into text + variable segments for the chip preview.
 * Known variables get their catalog label; unknown/malformed tokens fall back to
 * the trimmed token body so nothing is silently dropped.
 */
export const parseSubjectSegments = (
  subject: string,
  catalog: VariableScopeGroup[],
): SubjectSegment[] => {
  const segments: SubjectSegment[] = [];
  const pattern = /\{\{([^{}]*)\}\}/g;
  let last = 0;
  let match = pattern.exec(subject);
  while (match !== null) {
    if (match.index > last) {
      segments.push({ type: "text", text: subject.slice(last, match.index) });
    }
    const body = (match[1] ?? "").trim();
    const ref = parseRef(body);
    const label =
      (ref && resolveVariableLabel(catalog, ref.scope, ref.key)) || body;
    segments.push({ type: "variable", token: match[0], label });
    last = match.index + match[0].length;
    match = pattern.exec(subject);
  }
  if (last < subject.length) {
    segments.push({ type: "text", text: subject.slice(last) });
  }
  return segments;
};
