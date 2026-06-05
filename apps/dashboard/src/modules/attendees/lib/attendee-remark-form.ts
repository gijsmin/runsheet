/** Max note body length (spec 0029 §Validation Rules: note body 1–4000 chars). */
export const REMARK_BODY_MAX = 4000;

/** Whether a note body is valid to submit: trimmed length 1–4000. */
export const isValidRemarkBody = (body: string): boolean => {
  const trimmed = body.trim();
  return trimmed.length >= 1 && trimmed.length <= REMARK_BODY_MAX;
};
