/**
 * Attendee-specific inline-field validators. The generic commit/cancel state
 * machine (`inlineEditReducer`, `getInlineCommit`, `inlineTextValueEquals`, …)
 * now lives in the shared `@/lib/inline-edit` module and is re-exported here so
 * existing attendee imports stay stable.
 */
export {
  getInlineCommit,
  type InlineCommit,
  type InlineEditAction,
  type InlineEditState,
  initialInlineEditState,
  inlineEditReducer,
  inlineTextValueEquals,
} from "@/lib/inline-edit";

const ATTENDEE_NAME_MAX_LENGTH = 120;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** i18n keys reused from the create/edit form for the core identity fields. */
export type AttendeeIdentityErrorKey =
  | "attendees.formErrors.nameRequired"
  | "attendees.formErrors.nameTooLong"
  | "attendees.formErrors.emailInvalid";

/**
 * Validates + normalizes the inline NAME draft (required, trimmed, length-capped).
 * Mirrors the create/edit form bounds so inline edits and the form agree.
 */
export const validateInlineName = (
  draft: string,
):
  | { ok: true; value: string }
  | { ok: false; errorKey: AttendeeIdentityErrorKey } => {
  const value = draft.trim();
  if (value.length === 0) {
    return { ok: false, errorKey: "attendees.formErrors.nameRequired" };
  }
  if (value.length > ATTENDEE_NAME_MAX_LENGTH) {
    return { ok: false, errorKey: "attendees.formErrors.nameTooLong" };
  }
  return { ok: true, value };
};

/**
 * Validates + normalizes the inline EMAIL draft. Email is optional: a cleared
 * value normalizes to `null` (patch semantics — `updateAttendee({ email: null })`
 * clears it). A non-empty malformed value is rejected with the form's email key.
 */
export const validateInlineEmail = (
  draft: string,
):
  | { ok: true; value: string | null }
  | { ok: false; errorKey: AttendeeIdentityErrorKey } => {
  const value = draft.trim();
  if (value.length === 0) return { ok: true, value: null };
  if (!EMAIL_PATTERN.test(value)) {
    return { ok: false, errorKey: "attendees.formErrors.emailInvalid" };
  }
  return { ok: true, value };
};
