import type { CustomFieldValueEntry } from "@/modules/attendees/lib/attendee-form-model/field-types";
import type { AttendeeFieldErrorKey } from "@/modules/attendees/lib/attendee-form-model/field-values";

/** Mirrors the validation package's attendee name/email bounds (spec 0029 §Validation Rules). */
const ATTENDEE_NAME_MAX_LENGTH = 120;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The core (non-custom-field) attendee identity draft both forms edit. */
export type AttendeeIdentityDraft = {
  name: string;
  email: string;
  guestlistId: string;
};

/** i18n keys for the core-field form errors. */
export type AttendeeFormErrorKey =
  | "attendees.formErrors.nameRequired"
  | "attendees.formErrors.nameTooLong"
  | "attendees.formErrors.emailInvalid"
  | "attendees.formErrors.guestlistRequired";

export type AttendeeIdentityErrors = Partial<{
  name: AttendeeFormErrorKey;
  email: AttendeeFormErrorKey;
  guestlistId: AttendeeFormErrorKey;
}>;

/**
 * Validates the core identity fields. `requireGuestlist` is set on create (the
 * guestlist is chosen there); edit changes guestlist through its own affordance,
 * so an unchanged guestlist is fine. Email is optional but format-checked when
 * present, matching the server's `attendeeEmailSchema`.
 */
export const validateAttendeeIdentity = (
  draft: AttendeeIdentityDraft,
  options: { requireGuestlist: boolean },
): AttendeeIdentityErrors => {
  const errors: AttendeeIdentityErrors = {};
  const name = draft.name.trim();
  if (name.length === 0) {
    errors.name = "attendees.formErrors.nameRequired";
  } else if (name.length > ATTENDEE_NAME_MAX_LENGTH) {
    errors.name = "attendees.formErrors.nameTooLong";
  }
  const email = draft.email.trim();
  if (email.length > 0 && !EMAIL_PATTERN.test(email)) {
    errors.email = "attendees.formErrors.emailInvalid";
  }
  if (options.requireGuestlist && draft.guestlistId.length === 0) {
    errors.guestlistId = "attendees.formErrors.guestlistRequired";
  }
  return errors;
};

/** True when the optional email is empty or a well-formed address. */
export const isAttendeeEmailValid = (email: string): boolean => {
  const trimmed = email.trim();
  return trimmed.length === 0 || EMAIL_PATTERN.test(trimmed);
};

/** Build the `CreateAttendeeInput` core fields from a validated draft + values. */
export const buildCreateInput = (
  draft: AttendeeIdentityDraft,
  customFieldValues: readonly CustomFieldValueEntry[],
): {
  guestlistId: string;
  name: string;
  email?: string;
  customFieldValues: CustomFieldValueEntry[];
} => {
  const email = draft.email.trim();
  return {
    guestlistId: draft.guestlistId,
    name: draft.name.trim(),
    ...(email.length > 0 ? { email } : {}),
    customFieldValues: [...customFieldValues],
  };
};

/**
 * Build a patch-style `UpdateAttendeeInput`: only changed fields are included,
 * and a cleared email is sent as explicit `null` (patch semantics, Task 02
 * schema). Custom-field values are sent only when they changed so the
 * value-set diff stays minimal.
 */
export const buildUpdateInput = (
  draft: AttendeeIdentityDraft,
  initial: AttendeeIdentityDraft,
  args: {
    customFieldValues: readonly CustomFieldValueEntry[];
    customFieldValuesChanged: boolean;
  },
): {
  name?: string;
  email?: string | null;
  customFieldValues?: CustomFieldValueEntry[];
} => {
  const patch: {
    name?: string;
    email?: string | null;
    customFieldValues?: CustomFieldValueEntry[];
  } = {};
  const name = draft.name.trim();
  if (name !== initial.name.trim()) {
    patch.name = name;
  }
  const email = draft.email.trim();
  const initialEmail = initial.email.trim();
  if (email !== initialEmail) {
    patch.email = email.length > 0 ? email : null;
  }
  if (args.customFieldValuesChanged) {
    patch.customFieldValues = [...args.customFieldValues];
  }
  return patch;
};

/** True when the patch carries no changes (nothing to submit). */
export const isEmptyUpdate = (patch: Record<string, unknown>): boolean =>
  Object.keys(patch).length === 0;

/** The two core identity fields the grid autosaves (guestlist has its own affordance). */
export type AttendeeIdentityField = "name" | "email";

/**
 * Per-committed-field autosave decision. `save` carries the minimal patch/payload;
 * `invalid` carries the i18n key for the inline error (identity fields use the
 * core-field keys, custom fields the per-field-type keys).
 */
export type AutosaveDecision<
  TInput,
  TErrorKey = AttendeeFormErrorKey | AttendeeFieldErrorKey,
> =
  | { kind: "noop" }
  | { kind: "invalid"; errorKey: TErrorKey }
  | { kind: "save"; input: TInput };

/**
 * Decides whether a committed identity field (`name`/`email`) should autosave.
 * Reuses the same bounds as `validateAttendeeIdentity`; a cleared email saves as
 * explicit `null` (patch semantics). An unchanged value is a no-op so blur never
 * fires a redundant `updateAttendee`.
 */
export const getIdentityFieldDecision = (
  field: AttendeeIdentityField,
  draftValue: string,
  savedValue: string,
): AutosaveDecision<
  { name?: string; email?: string | null },
  AttendeeFormErrorKey
> => {
  const value = draftValue.trim();
  const saved = savedValue.trim();

  if (field === "name") {
    if (value.length === 0) {
      return { kind: "invalid", errorKey: "attendees.formErrors.nameRequired" };
    }
    if (value.length > ATTENDEE_NAME_MAX_LENGTH) {
      return { kind: "invalid", errorKey: "attendees.formErrors.nameTooLong" };
    }
    if (value === saved) return { kind: "noop" };
    return { kind: "save", input: { name: value } };
  }

  if (value.length > 0 && !EMAIL_PATTERN.test(value)) {
    return { kind: "invalid", errorKey: "attendees.formErrors.emailInvalid" };
  }
  if (value === saved) return { kind: "noop" };
  return { kind: "save", input: { email: value.length > 0 ? value : null } };
};
