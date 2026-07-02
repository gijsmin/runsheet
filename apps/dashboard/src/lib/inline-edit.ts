/**
 * Pure, framework-free commit/cancel state machine for a single click-to-edit
 * inline field, shared across detail surfaces (attendees, partners, …). A field
 * renders its value as read text by default; clicking enters edit mode on that
 * one field. Enter/blur commit, Escape cancels. These helpers own the
 * transitions and per-commit decision so the inline-edit components stay thin
 * and unit-testable.
 *
 * A field holds an opaque draft value of type `T` (a string for text/email/date,
 * a `string | null` for selects). `getInlineCommit` decides, per commit, whether
 * there is nothing to save (`noop`), the value is invalid (`invalid` + an i18n
 * key, stay in edit), or there is a valid change to persist (`save`). The decision
 * is built from a caller-supplied `validate` + `equals`, so this module never
 * hardcodes a field's rules.
 */

import type { TranslationKey } from "@runsheet/i18n";

/** Read vs active-edit mode for one inline field. */
type InlineEditMode = "read" | "edit";

/** State of one inline field: its mode, the in-flight draft, and any inline error. */
export type InlineEditState<T> = {
  mode: InlineEditMode;
  /** The working value while editing; only meaningful in `edit` mode. */
  draft: T;
  /** i18n key for the inline validation error, or `null` when valid. */
  errorKey: TranslationKey | null;
};

/** Transitions for the inline-edit reducer. */
export type InlineEditAction<T> =
  | { type: "start"; value: T }
  | { type: "change"; value: T }
  | { type: "cancel"; value: T }
  | { type: "setError"; errorKey: TranslationKey }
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
  | { kind: "invalid"; errorKey: TranslationKey }
  | { kind: "save"; value: TValue };

/** Configurable policy for what an inline editor does when the edit control blurs. */
export type InlineEditBlurBehavior = "save" | "cancel" | "none";

/** Generic edit action emitted by keyboard/blur interaction helpers. */
export type InlineEditExitAction = "save" | "cancel" | "none";

/** Maps the configured blur behavior to the edit action a blur should settle with. */
export const getInlineEditBlurAction = (
  behavior: InlineEditBlurBehavior,
): InlineEditExitAction => behavior;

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
  ) => { ok: true; value: TValue } | { ok: false; errorKey: TranslationKey };
  equals: (next: TValue, stored: TValue) => boolean;
}): InlineCommit<TValue> => {
  const result = args.validate(args.draft);
  if (!result.ok) return { kind: "invalid", errorKey: result.errorKey };
  if (args.equals(result.value, args.stored)) return { kind: "noop" };
  return { kind: "save", value: result.value };
};

/**
 * Keyboard policy shared by inline-edit components. Single-line inputs save on
 * Enter; textarea Enter inserts a newline unless Cmd/Ctrl is held; Escape
 * cancels in both modes.
 */
export const getInlineEditKeyAction = ({
  key,
  multiline,
  ctrlKey,
  metaKey,
}: {
  key: string;
  multiline: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}): InlineEditExitAction => {
  if (key === "Escape") return "cancel";
  if (key !== "Enter") return "none";
  if (!multiline || ctrlKey || metaKey) return "save";
  return "none";
};

/**
 * No-op equality for a clearable string inline field (name/email/domain). `null`
 * and `""` are treated as equal so re-committing an already-empty optional value
 * (e.g. an untouched empty field blurred shut) never fires a redundant mutation.
 */
export const inlineTextValueEquals = (
  next: string | null,
  stored: string | null,
): boolean => (next ?? "") === (stored ?? "");
