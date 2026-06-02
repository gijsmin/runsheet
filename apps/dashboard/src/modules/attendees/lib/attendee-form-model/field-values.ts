import { normalizeAttendeeCustomFieldValue } from "@runsheet/validation";
import {
  type CustomFieldValueEntry,
  coerceFieldValue,
  emptyValueForType,
  type FieldValue,
  type FieldValueErrors,
  type FieldValueState,
  parseFieldOptions,
  toCustomFieldType,
} from "@/modules/attendees/lib/attendee-form-model/field-types";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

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
export const coerceForValidation = (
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

export const errorKeyForCode = (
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
