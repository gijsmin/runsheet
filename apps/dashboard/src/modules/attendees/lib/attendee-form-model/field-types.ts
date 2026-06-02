import type { CustomFieldOption, CustomFieldType } from "@runsheet/validation";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";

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

/** Returns the empty/default editor value for a field type (a fresh create form). */
export const emptyValueForType = (
  type: CustomFieldRecord["type"],
): FieldValue =>
  type === "CHECKBOX" ? false : type === "MULTI_SELECT" ? [] : null;

/** Coerces an unknown stored/loaded value into the editor's `FieldValue`. */
export const coerceFieldValue = (value: unknown): FieldValue => {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value)) {
    return value.filter((entry): entry is string => typeof entry === "string");
  }
  return null;
};

const isOptionRecord = (
  value: unknown,
): value is { value: string; label: string; sortOrder?: number } =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { value?: unknown }).value === "string" &&
  typeof (value as { label?: unknown }).label === "string";
