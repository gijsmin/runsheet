import { z } from "zod";
import { validateCustomFieldDefinition } from "./default-values";
import { customFieldTypeInputSchema } from "./enums";
import {
  customFieldLabelSchema,
  customFieldOptionsInputSchema,
} from "./options";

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
