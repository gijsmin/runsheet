import type {
  CreateCustomFieldInput,
  CustomFieldRecord,
  UpdateCustomFieldInput,
} from "@/modules/guestlists/api/use-guestlists";
import {
  parseFieldDefaultValue,
  parseOptionDrafts,
  serializeOptionDrafts,
} from "@/modules/guestlists/lib/guestlist-form";
import type { FieldDraft } from "./types";

/** Default-shaped draft for the create form. */
export const emptyFieldDraft = (): FieldDraft => ({
  label: "",
  type: "TEXT",
  description: "",
  required: false,
  pinned: false,
  portalEditable: false,
  defaultValue: "",
  options: [],
});

/** Map a server-side `CustomFieldRecord` into an editable `FieldDraft`. */
export const fieldToDraft = (field: CustomFieldRecord): FieldDraft => ({
  label: field.label,
  type: field.type,
  description: field.description ?? "",
  required: field.required,
  pinned: field.sticky,
  portalEditable: field.portalEditable,
  defaultValue: stringifyDefaultValue(field),
  options: parseOptionDrafts(field.options),
});

/** Build a `CreateCustomFieldInput` from a validated `FieldDraft`. */
export const draftToCreateInput = (
  draft: FieldDraft,
): CreateCustomFieldInput => {
  const defaultValue = parseFieldDefaultValue(
    draft.type,
    draft.defaultValue,
    draft.options,
  );
  return {
    label: draft.label.trim(),
    type: draft.type,
    description: nullableTrim(draft.description),
    required: draft.required,
    sticky: draft.pinned,
    portalEditable: draft.portalEditable,
    options: optionsInput(draft),
    defaultValue: defaultValue === undefined ? null : defaultValue,
  };
};

/** Build an `UpdateCustomFieldInput` from a validated `FieldDraft`. */
export const draftToUpdateInput = (
  draft: FieldDraft,
): UpdateCustomFieldInput => {
  const defaultValue = parseFieldDefaultValue(
    draft.type,
    draft.defaultValue,
    draft.options,
  );
  return {
    label: draft.label.trim(),
    description: nullableTrim(draft.description),
    required: draft.required,
    sticky: draft.pinned,
    portalEditable: draft.portalEditable,
    options: optionsInput(draft),
    defaultValue: defaultValue === undefined ? null : defaultValue,
  };
};

/** Serializes select/multi-select options for the API; null for other field types. */
export const optionsInput = (draft: FieldDraft) =>
  draft.type === "SELECT" || draft.type === "MULTI_SELECT"
    ? serializeOptionDrafts(draft.options)
    : null;

/** Render a custom field's stored default value as an editable string. */
export const stringifyDefaultValue = (field: CustomFieldRecord): string => {
  if (field.defaultValue === null || field.defaultValue === undefined)
    return "";
  const options = parseOptionDrafts(field.options);
  if (field.type === "SELECT" && typeof field.defaultValue === "string") {
    return (
      options.find((option) => option.value === field.defaultValue)?.label ?? ""
    );
  }
  if (field.type === "MULTI_SELECT" && Array.isArray(field.defaultValue)) {
    return field.defaultValue
      .map((value) =>
        typeof value === "string"
          ? (options.find((option) => option.value === value)?.label ?? "")
          : "",
      )
      .filter(Boolean)
      .join(", ");
  }
  return String(field.defaultValue);
};

/** Return the trimmed string or null when empty. */
export const nullableTrim = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};
