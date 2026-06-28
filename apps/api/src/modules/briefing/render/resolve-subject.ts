import type { BriefingData } from "./briefing-data";
import { resolveBriefingVariable } from "./resolve-variables";

const CUSTOM_FIELD_PREFIX = "attendee.customField.";

/**
 * Parses a placeholder body (the text inside `{{ … }}`) into a `{scope, key}`
 * reference. `attendee.customField` is the only multi-segment scope, so it is
 * matched first; everything else splits on the first dot. Malformed bodies
 * (no scope/key, empty key) return `null`.
 */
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
 * Resolves `{{ scope.key }}` placeholders in an email subject against the SAME
 * bounded attendee context and allow-list as the body (`resolveBriefingVariable`),
 * keeping subject and body resolution consistent. A placeholder that is malformed,
 * off-catalog, or not allowed for the context resolves to an empty string — never
 * an error and never a leak. Text outside placeholders is preserved verbatim.
 */
export const resolveSubject = (subject: string, data: BriefingData): string =>
  subject.replace(/\{\{([^{}]*)\}\}/g, (_match, raw: string) => {
    const ref = parseRef(raw);
    return ref ? resolveBriefingVariable(ref, data) : "";
  });
