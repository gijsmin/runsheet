import {
  type CustomFieldOption,
  type CustomFieldType,
  normalizeAttendeeCustomFieldValue,
} from "@runsheet/validation";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/**
 * Pure, framework-free state model for the shared attendee custom-field value
 * editor. The create/edit forms and the Task 12 detail Overview tab all drive
 * this reducer + the helpers below so there is one source of truth for value
 * shapes, required-field validation, and the GraphQL input mapping.
 *
 * The GraphQL `CustomField.type` is an uppercase enum (`TEXT`) and `options` is
 * an opaque JSON scalar; the validation package expects the lowercase
 * `CustomFieldType` and a `CustomFieldOption[]`. This module owns that bridge so
 * the UI never hand-rolls per-type rules — the per-field-type validation comes
 * from `normalizeAttendeeCustomFieldValue` (spec 0029 §Validation Rules).
 */

/** A custom-field value as held in the editor before submit. Mirrors the stored jsonb shape. */
export type FieldValue = string | number | boolean | string[] | null;

/** Value-by-custom-field-id map. Missing keys are treated as empty (`null`). */
export type FieldValueState = Record<string, FieldValue>;

/** Per-custom-field-id validation error message keys. */
export type FieldValueErrors = Record<string, string>;

/** A single GraphQL `customFieldValues` entry, matching the input shape. */
export type CustomFieldValueEntry = {
  customFieldId: string;
  value: FieldValue;
};

const FIELD_TYPE_BY_ENUM: Record<CustomFieldRecord["type"], CustomFieldType> = {
  TEXT: "text",
  LONG_TEXT: "long_text",
  EMAIL: "email",
  PHONE: "phone",
  NUMBER: "number",
  DATE: "date",
  SELECT: "select",
  MULTI_SELECT: "multi_select",
  CHECKBOX: "checkbox",
};

/** Maps the GraphQL custom-field enum to the validation package's lowercase type. */
export const toCustomFieldType = (
  type: CustomFieldRecord["type"],
): CustomFieldType => FIELD_TYPE_BY_ENUM[type];

const isOptionRecord = (
  value: unknown,
): value is { value: string; label: string; sortOrder?: number } =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { value?: unknown }).value === "string" &&
  typeof (value as { label?: unknown }).label === "string";

/** Parses a custom field's opaque JSON `options` into typed, sorted options. */
export const parseFieldOptions = (
  options: CustomFieldRecord["options"],
): CustomFieldOption[] => {
  if (!Array.isArray(options)) return [];
  return options
    .filter(isOptionRecord)
    .map((option, index) => ({
      value: option.value,
      label: option.label,
      sortOrder:
        typeof option.sortOrder === "number" ? option.sortOrder : index,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
};

/** Returns a guestlist's ACTIVE custom fields in sort order (the editable set). */
export const getActiveCustomFields = (
  fields: readonly CustomFieldRecord[],
): CustomFieldRecord[] =>
  fields
    .filter((field) => field.status === "ACTIVE")
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);

/** Coerces an unknown stored/loaded value into the editor's `FieldValue`. */
const coerceFieldValue = (value: unknown): FieldValue => {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) {
    return value.filter((entry): entry is string => typeof entry === "string");
  }
  return null;
};

/** Returns the empty/default editor value for a field type (a fresh create form). */
export const emptyValueForType = (
  type: CustomFieldRecord["type"],
): FieldValue =>
  type === "CHECKBOX" ? false : type === "MULTI_SELECT" ? [] : null;

/**
 * Builds the initial value state for an editor from the active fields and any
 * already-stored values (`customFieldId` → value). Every active field gets a
 * key (so the create form renders empty fields too); stored values win.
 */
export const buildFieldValueState = (
  activeFields: readonly CustomFieldRecord[],
  storedValues: readonly CustomFieldValueEntry[] = [],
): FieldValueState => {
  const storedById = new Map(
    storedValues.map((entry) => [entry.customFieldId, entry.value]),
  );
  const state: FieldValueState = {};
  for (const field of activeFields) {
    state[field.id] = storedById.has(field.id)
      ? coerceFieldValue(storedById.get(field.id))
      : emptyValueForType(field.type);
  }
  return state;
};

/** Maps loaded `AttendeeCustomFieldValue` rows into editor entries. */
export const toValueEntries = (
  values: readonly { customField: { id: string }; value: unknown }[],
): CustomFieldValueEntry[] =>
  values.map((entry) => ({
    customFieldId: entry.customField.id,
    value: coerceFieldValue(entry.value),
  }));

/** Reducer actions for the value editor. */
export type FieldValueAction =
  | { type: "set"; customFieldId: string; value: FieldValue }
  | { type: "toggleMulti"; customFieldId: string; option: string }
  | { type: "reset"; state: FieldValueState };

/** Pure reducer for the shared value editor. */
export const fieldValueReducer = (
  state: FieldValueState,
  action: FieldValueAction,
): FieldValueState => {
  switch (action.type) {
    case "set":
      return { ...state, [action.customFieldId]: action.value };
    case "toggleMulti": {
      const current = state[action.customFieldId];
      const selected = Array.isArray(current) ? current : [];
      const next = selected.includes(action.option)
        ? selected.filter((value) => value !== action.option)
        : [...selected, action.option];
      return { ...state, [action.customFieldId]: next };
    }
    case "reset":
      return action.state;
  }
};

/**
 * Validates and normalizes every active field's value, reusing the 0026 per-type
 * rules via `normalizeAttendeeCustomFieldValue` (required active fields must have
 * a valid value; optional empties normalize to `null`). Returns either the
 * normalized entries to submit, or per-field error message keys.
 */
export const normalizeFieldValues = (
  activeFields: readonly CustomFieldRecord[],
  state: FieldValueState,
  t: (key: AttendeeFieldErrorKey) => string,
):
  | { ok: true; entries: CustomFieldValueEntry[] }
  | { ok: false; errors: FieldValueErrors } => {
  const entries: CustomFieldValueEntry[] = [];
  const errors: FieldValueErrors = {};

  for (const field of activeFields) {
    const result = normalizeAttendeeCustomFieldValue({
      type: toCustomFieldType(field.type),
      options: parseFieldOptions(field.options),
      required: field.required,
      value: coerceForValidation(field.type, state[field.id] ?? null),
    });
    if (result.ok) {
      entries.push({ customFieldId: field.id, value: result.value });
    } else {
      errors[field.id] = t(errorKeyForCode(result.code));
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, entries };
};

/**
 * The editor holds number inputs as raw strings so typing stays natural; coerce
 * a non-empty numeric string to a number before per-type validation. A blank or
 * non-numeric string is left untouched so the validator reports it correctly.
 */
const coerceForValidation = (
  type: CustomFieldRecord["type"],
  value: FieldValue,
): FieldValue => {
  if (type !== "NUMBER" || typeof value !== "string") return value;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : value;
};

/** i18n keys for the editor's per-field validation messages. */
export type AttendeeFieldErrorKey =
  | "attendees.fields.errors.required"
  | "attendees.fields.errors.invalidType"
  | "attendees.fields.errors.invalidOption";

const errorKeyForCode = (
  code: "REQUIRED" | "INVALID_TYPE" | "INVALID_OPTION",
): AttendeeFieldErrorKey => {
  switch (code) {
    case "REQUIRED":
      return "attendees.fields.errors.required";
    case "INVALID_OPTION":
      return "attendees.fields.errors.invalidOption";
    default:
      return "attendees.fields.errors.invalidType";
  }
};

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

const isEmptyEntryValue = (value: FieldValue): boolean =>
  value === null ||
  (Array.isArray(value) && value.length === 0) ||
  (typeof value === "string" && value.trim().length === 0);

const valuesEqual = (a: FieldValue, b: FieldValue): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((entry, index) => entry === b[index]);
  }
  return a === b;
};

/**
 * Structural equality between two value-entry sets, treating empty entries
 * (`null`, `""`, `[]`) as absent so "no value" equals "field omitted". This
 * keeps the edit form from sending a no-op value update (and a spurious
 * `attendee.custom_field_value_updated` activity) when nothing changed.
 */
export const customFieldValuesEqual = (
  a: readonly CustomFieldValueEntry[],
  b: readonly CustomFieldValueEntry[],
): boolean => {
  const present = (entries: readonly CustomFieldValueEntry[]) =>
    new Map(
      entries
        .filter((entry) => !isEmptyEntryValue(entry.value))
        .map((entry) => [entry.customFieldId, entry.value]),
    );
  const left = present(a);
  const right = present(b);
  if (left.size !== right.size) return false;
  for (const [id, value] of left) {
    const other = right.get(id);
    if (other === undefined || !valuesEqual(value, other)) return false;
  }
  return true;
};

/* -------------------------------------------------------------------------- *
 * Inline-autosave decisions (DESIGN-FIX: directly-editable Overview grid)
 *
 * The Overview QuickFields grid commits one field at a time and persists
 * automatically (debounced). These pure helpers decide, per committed field,
 * whether there is nothing to do, the value is invalid (skip + show the inline
 * error), or there is a valid change to save — and build the GraphQL payload.
 * Keeping the decisions here means the autosave hook stays a thin orchestrator
 * and the rules are unit-tested in isolation.
 * -------------------------------------------------------------------------- */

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

/** A custom-field save decision also reports siblings whose value is invalid. */
export type CustomFieldSaveDecision = AutosaveDecision<
  CustomFieldValueEntry[],
  AttendeeFieldErrorKey
> & {
  /** ACTIVE fields (other than the committed one) that failed validation. */
  invalidFieldIds: string[];
};

/**
 * Validates the COMMITTED custom field in isolation (so an in-progress invalid
 * edit on one field never blocks autosaving another) and, when it is valid and
 * changed, builds the FULL value-set replacement that `setAttendeeCustomFieldValues`
 * expects. Any OTHER active field that currently fails validation keeps its
 * stored value in the payload (so a half-typed sibling is preserved, not
 * dropped) and is reported back in `invalidFieldIds`.
 */
export const getCustomFieldSaveDecision = (
  committedField: CustomFieldRecord,
  activeFields: readonly CustomFieldRecord[],
  state: FieldValueState,
  storedEntries: readonly CustomFieldValueEntry[],
): CustomFieldSaveDecision => {
  const committed = normalizeAttendeeCustomFieldValue({
    type: toCustomFieldType(committedField.type),
    options: parseFieldOptions(committedField.options),
    required: committedField.required,
    value: coerceForValidation(
      committedField.type,
      state[committedField.id] ?? null,
    ),
  });
  if (!committed.ok) {
    return {
      kind: "invalid",
      errorKey: errorKeyForCode(committed.code),
      invalidFieldIds: [],
    };
  }

  const storedById = new Map(
    storedEntries.map((entry) => [entry.customFieldId, entry.value]),
  );
  const entries: CustomFieldValueEntry[] = [];
  const invalidFieldIds: string[] = [];

  for (const field of activeFields) {
    if (field.id === committedField.id) {
      entries.push({ customFieldId: field.id, value: committed.value });
      continue;
    }
    const sibling = normalizeAttendeeCustomFieldValue({
      type: toCustomFieldType(field.type),
      options: parseFieldOptions(field.options),
      required: field.required,
      value: coerceForValidation(field.type, state[field.id] ?? null),
    });
    if (sibling.ok) {
      entries.push({ customFieldId: field.id, value: sibling.value });
    } else {
      // Preserve the half-typed sibling's last stored value; it keeps its error.
      invalidFieldIds.push(field.id);
      entries.push({
        customFieldId: field.id,
        value: coerceFieldValue(storedById.get(field.id) ?? null),
      });
    }
  }

  if (customFieldValuesEqual(storedEntries, entries)) {
    return { kind: "noop", invalidFieldIds };
  }
  return { kind: "save", input: entries, invalidFieldIds };
};
