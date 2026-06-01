/**
 * Pure, framework-free commit/cancel state machine for a single click-to-edit
 * inline field (USER-DIRECTED REFACTOR: read-first attendee detail). The Overview
 * detail grid renders each value as read text by default; clicking it enters edit
 * mode on THIS field only. Enter/blur commit, Escape cancels. These helpers own
 * the transitions and the per-commit decision so the inline-edit components stay
 * thin and the rules are unit-tested in isolation.
 *
 * A field holds an opaque draft value of type `T` (a string for text/email/date,
 * a `string | null` for selects). `getInlineCommit` decides, per commit, whether
 * there is nothing to save (`noop`), the value is invalid (`invalid` + an i18n
 * key, stay in edit), or there is a valid change to persist (`save`). The decision
 * is built from a caller-supplied `validate` + `equals`, so this module never
 * hardcodes a field's rules.
 */

/** Read vs active-edit mode for one inline field. */
export type InlineEditMode = "read" | "edit";

/** State of one inline field: its mode, the in-flight draft, and any inline error. */
export type InlineEditState<T> = {
  mode: InlineEditMode;
  /** The working value while editing; only meaningful in `edit` mode. */
  draft: T;
  /** i18n key for the inline validation error, or `null` when valid. */
  errorKey: string | null;
};

/** Transitions for the inline-edit reducer. */
export type InlineEditAction<T> =
  | { type: "start"; value: T }
  | { type: "change"; value: T }
  | { type: "cancel"; value: T }
  | { type: "setError"; errorKey: string }
  | { type: "clearError" };

/** The initial (read) state for an inline field seeded with the stored value. */
export const initialInlineEditState = <T>(value: T): InlineEditState<T> => ({
  mode: "read",
  draft: value,
  errorKey: null,
});

/**
 * Pure reducer for one inline field. `start` enters edit mode seeded with the
 * current stored value; `change` updates the draft and clears any error so the
 * message does not linger while the user fixes the value; `cancel` returns to
 * read mode and restores the passed-in stored value (Escape/click-away-invalid);
 * `setError` keeps the field in edit and tags the inline error (invalid commit or
 * failed save); `clearError` drops the error without leaving edit.
 */
export const inlineEditReducer = <T>(
  state: InlineEditState<T>,
  action: InlineEditAction<T>,
): InlineEditState<T> => {
  switch (action.type) {
    case "start":
      return { mode: "edit", draft: action.value, errorKey: null };
    case "change":
      return state.mode === "edit"
        ? { ...state, draft: action.value, errorKey: null }
        : state;
    case "cancel":
      return { mode: "read", draft: action.value, errorKey: null };
    case "setError":
      return { mode: "edit", draft: state.draft, errorKey: action.errorKey };
    case "clearError":
      return state.errorKey === null ? state : { ...state, errorKey: null };
  }
};

/**
 * Per-commit decision for an inline field. `noop` when the draft equals the
 * stored value (so a blur/Enter never fires a redundant mutation); `invalid`
 * with an i18n key when the draft fails validation (stay in edit, show the
 * error); `save` with the normalized value to persist otherwise.
 */
export type InlineCommit<TValue> =
  | { kind: "noop" }
  | { kind: "invalid"; errorKey: string }
  | { kind: "save"; value: TValue };

/**
 * Decides what a commit (Enter / blur / selection) should do for one field.
 * `validate` returns either the normalized value to save or an inline error key;
 * `equals` compares the normalized value to the stored value so an unchanged edit
 * is a no-op. The committed field is validated in isolation — invalid drafts on
 * other fields never block this one.
 */
export const getInlineCommit = <TDraft, TValue>(args: {
  draft: TDraft;
  stored: TValue;
  validate: (
    draft: TDraft,
  ) => { ok: true; value: TValue } | { ok: false; errorKey: string };
  equals: (next: TValue, stored: TValue) => boolean;
}): InlineCommit<TValue> => {
  const result = args.validate(args.draft);
  if (!result.ok) return { kind: "invalid", errorKey: result.errorKey };
  if (args.equals(result.value, args.stored)) return { kind: "noop" };
  return { kind: "save", value: result.value };
};

/**
 * No-op equality for a clearable string inline field (name/email). `null` and `""`
 * are treated as equal so re-committing an already-empty optional value (e.g. an
 * untouched empty email blurred shut) never fires a redundant mutation.
 */
export const inlineTextValueEquals = (
  next: string | null,
  stored: string | null,
): boolean => (next ?? "") === (stored ?? "");

/* -------------------------------------------------------------------------- *
 * Value normalization for the attendee identity inline fields (name/email).
 * Custom-field inline values reuse `normalizeAttendeeCustomFieldValue` through
 * `attendee-detail-fields.ts`; these cover the two core fields the grid edits.
 * -------------------------------------------------------------------------- */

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
