import { normalizeAttendeeCustomFieldValue } from "@runsheet/validation";
import {
  type AttendeeFieldErrorKey,
  type CustomFieldValueEntry,
  type FieldValue,
  parseFieldOptions,
  toCustomFieldType,
} from "@/modules/attendees/lib/attendee-form-model";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

/** Maps the validation error code to the editor's per-field i18n key. */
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

/**
 * The editor holds number inputs as raw strings so typing stays natural; coerce a
 * non-empty numeric string to a number before per-type validation. A blank or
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

/** Validates a single custom-field draft, returning the normalized value or an error key. */
export const validateCustomFieldValue = (
  field: CustomFieldRecord,
  draft: FieldValue,
):
  | { ok: true; value: FieldValue }
  | { ok: false; errorKey: AttendeeFieldErrorKey } => {
  const result = normalizeAttendeeCustomFieldValue({
    type: toCustomFieldType(field.type),
    options: parseFieldOptions(field.options),
    required: field.required,
    value: coerceForValidation(field.type, draft),
  });
  if (result.ok) return { ok: true, value: result.value };
  return { ok: false, errorKey: errorKeyForCode(result.code) };
};

/** True when two custom-field values are equal (order-sensitive for multi-select). */
export const customFieldValueEquals = (
  a: FieldValue,
  b: FieldValue,
): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((entry, index) => entry === b[index]);
  }
  return a === b;
};

/**
 * Builds the FULL `setAttendeeCustomFieldValues` payload for the active fields
 * with ONE field replaced by `nextValue`. Every other active field keeps its
 * already-stored value (the backend preserves values outside the current
 * guestlist separately, so only the in-guestlist active set is sent). Used after
 * a single inline field commits.
 */
export const buildCustomFieldValueSet = (
  activeFields: readonly CustomFieldRecord[],
  storedById: ReadonlyMap<string, FieldValue>,
  changedFieldId: string,
  nextValue: FieldValue,
): CustomFieldValueEntry[] =>
  activeFields.map((field) => ({
    customFieldId: field.id,
    value:
      field.id === changedFieldId
        ? nextValue
        : (storedById.get(field.id) ?? null),
  }));

/** True when the inline field type uses a free-text/number/date input (commit on Enter/blur). */
export const isTextLikeField = (type: CustomFieldRecord["type"]): boolean =>
  type === "TEXT" ||
  type === "EMAIL" ||
  type === "PHONE" ||
  type === "NUMBER" ||
  type === "DATE";

/** Maps a text-like custom-field type to its HTML input type. */
export const customFieldInputType = (
  type: CustomFieldRecord["type"],
): string => {
  switch (type) {
    case "EMAIL":
      return "email";
    case "NUMBER":
      return "number";
    case "DATE":
      return "date";
    case "PHONE":
      return "tel";
    default:
      return "text";
  }
};

/** Coerces a stored custom-field value into the raw string a text input edits. */
export const customFieldInputString = (value: FieldValue): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
};

/**
 * Formats a stored custom-field value for the READ display (option labels, the
 * multi-select join, yes for a checked box). Returns an empty string for an empty
 * value so the caller can render the muted "add" placeholder.
 */
export const formatCustomFieldDisplay = (
  field: CustomFieldRecord,
  value: FieldValue,
  labels: { checkboxYes: string; multiSelectSeparator: string },
): string => {
  if (field.type === "CHECKBOX") {
    return value === true ? labels.checkboxYes : "";
  }
  if (field.type === "SELECT") {
    const options = parseFieldOptions(field.options);
    const match = options.find((option) => option.value === value);
    return match?.label ?? (typeof value === "string" ? value : "");
  }
  if (field.type === "MULTI_SELECT") {
    const options = parseFieldOptions(field.options);
    const selected = Array.isArray(value) ? value : [];
    if (selected.length === 0) return "";
    return selected
      .map(
        (entry) =>
          options.find((option) => option.value === entry)?.label ?? entry,
      )
      .join(labels.multiSelectSeparator);
  }
  if (field.type === "DATE") {
    return typeof value === "string" ? formatCustomFieldDate(value) : "";
  }
  if (typeof value === "number") return String(value);
  return typeof value === "string" ? value.trim() : "";
};

/**
 * Renders a stored date-only value ("YYYY-MM-DD") as "Mon DD, YYYY" so the
 * detail surface never leaks raw ISO. Formatted in UTC so a date-only value
 * keeps its calendar day regardless of the viewer's timezone; an empty value
 * renders blank and an unparseable one is returned untouched (never crashes).
 */
const formatCustomFieldDate = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const ms = Date.parse(trimmed);
  if (Number.isNaN(ms)) return trimmed;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(ms));
};
