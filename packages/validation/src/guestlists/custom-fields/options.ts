import { z } from "zod";
import { toAsciiKeyBase } from "../core";

export const CUSTOM_FIELD_KEY_MAX_LENGTH = 60;
const CUSTOM_FIELD_OPTION_VALUE_MAX_LENGTH = 60;

export const customFieldLabelSchema = z.string().trim().min(1).max(120);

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

export const customFieldOptionsInputSchema = z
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
