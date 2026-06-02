import { z } from "zod";
import { type CustomFieldType, optionFieldTypes } from "./enums";
import type { CustomFieldOption } from "./options";

export type CustomFieldDefinitionValidation =
  | { ok: true }
  | { ok: false; issues: { path: (string | number)[]; message: string }[] };

/** Validates custom-field options and default values against the field type. */
export const validateCustomFieldDefinition = (args: {
  type: CustomFieldType;
  options: readonly CustomFieldOption[] | null;
  defaultValue: unknown;
}): CustomFieldDefinitionValidation => {
  const issues: { path: (string | number)[]; message: string }[] = [];
  const options = args.options ?? [];
  const hasOptions = options.length > 0;

  if (optionFieldTypes.has(args.type)) {
    if (!hasOptions) {
      issues.push({
        path: ["options"],
        message: "Select fields require at least one option",
      });
    }
  } else if (hasOptions) {
    issues.push({
      path: ["options"],
      message: "Options are only allowed for select fields",
    });
  }

  const normalizedDefault = normalizeCustomFieldDefaultValue({
    type: args.type,
    options,
    defaultValue: args.defaultValue,
  });
  if (!normalizedDefault.ok) {
    issues.push({
      path: ["defaultValue"],
      message: normalizedDefault.message,
    });
  }

  return issues.length === 0 ? { ok: true } : { ok: false, issues };
};

/** Normalizes a custom-field default value according to its field type. */
export const normalizeCustomFieldDefaultValue = (args: {
  type: CustomFieldType;
  options: readonly CustomFieldOption[];
  defaultValue: unknown;
}):
  | { ok: true; value: string | number | boolean | string[] | null }
  | { ok: false; message: string } => {
  const value = args.defaultValue;
  if (value === null || value === undefined) return { ok: true, value: null };

  switch (args.type) {
    case "text":
    case "long_text":
    case "phone":
      return typeof value === "string"
        ? { ok: true, value }
        : { ok: false, message: "Default value must be text" };
    case "email":
      return typeof value === "string" && z.email().safeParse(value).success
        ? { ok: true, value }
        : { ok: false, message: "Default value must be an email" };
    case "date":
      return typeof value === "string" && isValidIsoDateOnly(value)
        ? { ok: true, value }
        : { ok: false, message: "Default value must be a YYYY-MM-DD date" };
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        ? { ok: true, value }
        : { ok: false, message: "Default value must be a number" };
    case "checkbox":
      return typeof value === "boolean"
        ? { ok: true, value }
        : { ok: false, message: "Default value must be true or false" };
    case "select": {
      const allowed = new Set(args.options.map((option) => option.value));
      return typeof value === "string" && allowed.has(value)
        ? { ok: true, value }
        : { ok: false, message: "Default value must match an option" };
    }
    case "multi_select": {
      const allowed = new Set(args.options.map((option) => option.value));
      if (
        !Array.isArray(value) ||
        !value.every((entry) => typeof entry === "string" && allowed.has(entry))
      ) {
        return {
          ok: false,
          message: "Default values must match available options",
        };
      }
      return { ok: true, value };
    }
  }
};

const isValidIsoDateOnly = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
};
