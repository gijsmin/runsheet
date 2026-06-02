import { z } from "zod";
import { toAsciiKeyBase } from "./core";

export const customFieldTypeValues = [
  "text",
  "long_text",
  "email",
  "phone",
  "number",
  "date",
  "select",
  "multi_select",
  "checkbox",
] as const;
export type CustomFieldType = (typeof customFieldTypeValues)[number];

export const customFieldStatusValues = ["active", "archived"] as const;
export type CustomFieldStatus = (typeof customFieldStatusValues)[number];

const CUSTOM_FIELD_KEY_MAX_LENGTH = 60;
const CUSTOM_FIELD_OPTION_VALUE_MAX_LENGTH = 60;

const optionFieldTypes = new Set<CustomFieldType>(["select", "multi_select"]);

export const customFieldStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform(
    (value): CustomFieldStatus => value.toLowerCase() as CustomFieldStatus,
  );

export const customFieldTypeInputSchema = z
  .enum([
    "TEXT",
    "LONG_TEXT",
    "EMAIL",
    "PHONE",
    "NUMBER",
    "DATE",
    "SELECT",
    "MULTI_SELECT",
    "CHECKBOX",
  ])
  .transform(
    (value): CustomFieldType =>
      value.toLowerCase() as (typeof customFieldTypeValues)[number],
  );

const customFieldLabelSchema = z.string().trim().min(1).max(120);

export const customFieldKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(CUSTOM_FIELD_KEY_MAX_LENGTH)
  .regex(/^[a-z0-9_]+$/, "field key must be lowercase snake_case");

export const customFieldOptionValueSchema = z
  .string()
  .trim()
  .min(1)
  .max(CUSTOM_FIELD_OPTION_VALUE_MAX_LENGTH)
  .regex(/^[a-z0-9_]+$/, "option value must be lowercase snake_case");

export type CustomFieldOptionInput = {
  value?: string | null | undefined;
  label: string;
  sortOrder?: number | null | undefined;
};

export type CustomFieldOption = {
  value: string;
  label: string;
  sortOrder: number;
};

const customFieldOptionInputSchema = z.object({
  value: customFieldOptionValueSchema.nullable().optional(),
  label: z.string().trim().min(1).max(120),
  sortOrder: z.number().int().min(0).nullable().optional(),
});

const customFieldOptionsInputSchema = z
  .array(customFieldOptionInputSchema)
  .max(100)
  .superRefine((options, ctx) => {
    const suppliedValues = new Set<string>();
    for (let index = 0; index < options.length; index++) {
      const value = options[index]?.value;
      if (!value) continue;
      if (suppliedValues.has(value)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "value"],
          message: "Option values must be unique",
        });
      }
      suppliedValues.add(value);
    }
  })
  .transform((options) => normalizeCustomFieldOptions(options));

const nullableJsonValueSchema = z.unknown().nullable();

export const createCustomFieldInputSchema = z
  .object({
    label: customFieldLabelSchema,
    type: customFieldTypeInputSchema,
    description: z.string().trim().max(1000).nullable().optional(),
    required: z.boolean().optional(),
    sticky: z.boolean().optional(),
    portalEditable: z.boolean().optional(),
    options: customFieldOptionsInputSchema.nullable().optional(),
    defaultValue: nullableJsonValueSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const result = validateCustomFieldDefinition({
      type: value.type,
      options: value.options ?? null,
      defaultValue: value.defaultValue ?? null,
    });
    if (!result.ok) {
      for (const issue of result.issues) {
        ctx.addIssue({
          code: "custom",
          path: issue.path,
          message: issue.message,
        });
      }
    }
  });

export type CreateCustomFieldInput = z.infer<
  typeof createCustomFieldInputSchema
>;

const UPDATE_CUSTOM_FIELD_KEYS = [
  "label",
  "description",
  "required",
  "sticky",
  "portalEditable",
  "options",
  "defaultValue",
] as const;

export const updateCustomFieldInputSchema = z
  .object({
    label: customFieldLabelSchema.optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    required: z.boolean().optional(),
    sticky: z.boolean().optional(),
    portalEditable: z.boolean().optional(),
    options: customFieldOptionsInputSchema.nullable().optional(),
    defaultValue: nullableJsonValueSchema.optional(),
  })
  .refine(
    (value) => UPDATE_CUSTOM_FIELD_KEYS.some((key) => value[key] !== undefined),
    { message: "Provide at least one field to update" },
  );

export type UpdateCustomFieldInput = z.infer<
  typeof updateCustomFieldInputSchema
>;

export const reorderCustomFieldsInputSchema = z.object({
  customFieldIds: z.array(z.uuid()).min(1).max(250),
});

export type ReorderCustomFieldsInput = z.infer<
  typeof reorderCustomFieldsInputSchema
>;

/** Builds a snake_case custom-field key from a label. */
export const generateCustomFieldKey = (label: string): string =>
  toAsciiKeyBase(label, "_", "field", CUSTOM_FIELD_KEY_MAX_LENGTH);

/** Builds a unique snake_case custom-field option value from a label. */
export const generateCustomFieldOptionValue = (
  label: string,
  existingValues: ReadonlySet<string> = new Set(),
): string => {
  const base = toAsciiKeyBase(
    label,
    "_",
    "option",
    CUSTOM_FIELD_OPTION_VALUE_MAX_LENGTH,
  );
  if (!existingValues.has(base)) return base;

  let suffix = 2;
  while (true) {
    const suffixText = `_${suffix}`;
    const candidate = `${base.slice(
      0,
      CUSTOM_FIELD_OPTION_VALUE_MAX_LENGTH - suffixText.length,
    )}${suffixText}`;
    if (!existingValues.has(candidate)) return candidate;
    suffix += 1;
  }
};

/** Normalizes custom-field options and generates missing option values. */
export const normalizeCustomFieldOptions = (
  options: readonly CustomFieldOptionInput[],
): CustomFieldOption[] => {
  const usedValues = new Set<string>();
  return options.map((option, index) => {
    const suppliedValue = option.value?.trim();
    const value =
      suppliedValue && suppliedValue.length > 0
        ? suppliedValue
        : generateCustomFieldOptionValue(option.label, usedValues);
    usedValues.add(value);
    return {
      value,
      label: option.label.trim(),
      sortOrder: option.sortOrder ?? index,
    };
  });
};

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
