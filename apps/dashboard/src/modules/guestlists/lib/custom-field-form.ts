import type { useTranslation } from "@runsheet/i18n";
import type { Resolver, UseFormReturn } from "react-hook-form";
import { coerceAppError } from "@/lib/app-error";
import type {
  CreateCustomFieldInput,
  CustomFieldRecord,
  UpdateCustomFieldInput,
} from "@/modules/guestlists/api/use-guestlists";
import {
  type FieldType,
  hasDuplicateOptionLabels,
  hasUsableSelectOptions,
  type OptionDraft,
  parseFieldDefaultValue,
  parseOptionDrafts,
  serializeOptionDrafts,
} from "@/modules/guestlists/lib/guestlist-form";

type Translate = ReturnType<typeof useTranslation>;

export type FieldDraft = {
  label: string;
  type: FieldType;
  description: string;
  required: boolean;
  pinned: boolean;
  defaultValue: string;
  options: OptionDraft[];
};

export type FieldErrors = Partial<
  Record<"label" | "options" | "defaultValue" | "form", string>
>;

/** Default-shaped draft for the create form. */
export const emptyFieldDraft = (): FieldDraft => ({
  label: "",
  type: "TEXT",
  description: "",
  required: false,
  pinned: false,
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
    options: optionsInput(draft),
    defaultValue: defaultValue === undefined ? null : defaultValue,
  };
};

/** Serializes select/multi-select options for the API; null for other field types. */
export const optionsInput = (draft: FieldDraft) =>
  draft.type === "SELECT" || draft.type === "MULTI_SELECT"
    ? serializeOptionDrafts(draft.options)
    : null;

/** Validate a draft and return per-field error message keys. */
export const validateFieldDraft = (
  draft: FieldDraft,
  t: Translate,
): FieldErrors => {
  const errors: FieldErrors = {};
  if (draft.label.trim().length === 0) {
    errors.label = t("guestlists.errors.fieldNameRequired");
  }
  if (draft.type === "SELECT" || draft.type === "MULTI_SELECT") {
    if (!hasUsableSelectOptions(draft.options)) {
      errors.options = t("guestlists.errors.selectOptionsRequired");
    } else if (
      draft.options.some((option) => option.label.trim().length === 0)
    ) {
      errors.options = t("guestlists.errors.optionNamesRequired");
    } else if (hasDuplicateOptionLabels(draft.options)) {
      errors.options = t("guestlists.errors.optionNamesUnique");
    }
  }
  if (
    parseFieldDefaultValue(draft.type, draft.defaultValue, draft.options) ===
    undefined
  ) {
    errors.defaultValue = t("guestlists.errors.defaultValueInvalid");
  }
  return errors;
};

/** Map a server error into a `FieldErrors` shape for the drawer form. */
export const mapFieldError = (error: unknown, t: Translate): FieldErrors => {
  const appError = coerceAppError(error);
  if (appError?.code === "CONFLICT") {
    return { label: t("guestlists.errors.duplicateFieldName") };
  }
  if (appError?.code === "INVALID_INPUT") {
    if (appError.path?.[0] === "label") {
      return { label: t("guestlists.errors.fieldNameRequired") };
    }
    if (appError.path?.[0] === "options") {
      return { options: t("guestlists.errors.selectOptionsRequired") };
    }
    if (appError.path?.[0] === "defaultValue") {
      return { defaultValue: t("guestlists.errors.defaultValueInvalid") };
    }
  }
  return { form: t("guestlists.errors.unknown") };
};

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

/** Human-readable label for a custom field type. */
export const fieldTypeLabel = (type: FieldType, t: Translate): string => {
  switch (type) {
    case "TEXT":
      return t("guestlists.types.TEXT");
    case "LONG_TEXT":
      return t("guestlists.types.LONG_TEXT");
    case "EMAIL":
      return t("guestlists.types.EMAIL");
    case "PHONE":
      return t("guestlists.types.PHONE");
    case "NUMBER":
      return t("guestlists.types.NUMBER");
    case "DATE":
      return t("guestlists.types.DATE");
    case "SELECT":
      return t("guestlists.types.SELECT");
    case "MULTI_SELECT":
      return t("guestlists.types.MULTI_SELECT");
    case "CHECKBOX":
      return t("guestlists.types.CHECKBOX");
  }
};

/** Number of configured select options for compact field-list badges. */
export const customFieldOptionCount = (field: CustomFieldRecord): number =>
  parseOptionDrafts(field.options).length;

/** Placeholder copy for the default-value input, varies by field type. */
export const defaultValuePlaceholder = (
  type: FieldType,
  t: Translate,
): string => {
  if (type === "CHECKBOX") return t("guestlists.placeholders.checkboxDefault");
  if (type === "SELECT") return t("guestlists.placeholders.selectDefault");
  if (type === "MULTI_SELECT") {
    return t("guestlists.placeholders.multiSelectDefault");
  }
  return t("guestlists.placeholders.defaultValue");
};

/** react-hook-form `Resolver` wrapping `validateFieldDraft`. */
export const fieldDraftResolver =
  (t: Translate): Resolver<FieldDraft> =>
  async (values) => {
    const errors = validateFieldDraft(values, t);
    const rhfErrors: Record<string, { type: string; message: string }> = {};
    if (errors.label)
      rhfErrors.label = { type: "manual", message: errors.label };
    if (errors.options) {
      rhfErrors.options = { type: "manual", message: errors.options };
    }
    if (errors.defaultValue) {
      rhfErrors.defaultValue = { type: "manual", message: errors.defaultValue };
    }
    if (Object.keys(rhfErrors).length === 0) {
      return { values, errors: {} };
    }
    return { values: {}, errors: rhfErrors };
  };

/** Apply a `FieldErrors` shape (from `mapFieldError`) onto a react-hook-form instance. */
export const applyFieldErrorsToForm = (
  form: UseFormReturn<FieldDraft>,
  errors: FieldErrors,
): void => {
  if (errors.label) {
    form.setError("label", { type: "server", message: errors.label });
  }
  if (errors.options) {
    form.setError("options", { type: "server", message: errors.options });
  }
  if (errors.defaultValue) {
    form.setError("defaultValue", {
      type: "server",
      message: errors.defaultValue,
    });
  }
  if (errors.form) {
    form.setError("root", { type: "server", message: errors.form });
  }
};
