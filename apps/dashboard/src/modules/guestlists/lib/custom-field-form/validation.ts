import type { Resolver, UseFormReturn } from "react-hook-form";
import { coerceAppError } from "@/lib/app-error";
import {
  hasDuplicateOptionLabels,
  hasUsableSelectOptions,
  parseFieldDefaultValue,
} from "@/modules/guestlists/lib/guestlist-form";
import type { FieldDraft, FieldErrors, Translate } from "./types";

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
