import { z } from "zod";
import { templateDocumentSchema } from "./document";
import { templateTypeInputSchema } from "./enums";
import {
  templateDescriptionSchema,
  templateNameSchema,
  templateSubjectSchema,
} from "./primitives";
import { templateStyleConfigurationSchema } from "./style";

/**
 * Create input. `content`/`styleConfiguration` are validated structurally here;
 * type-scoped content validation runs in the resolver via
 * `validateTemplateContent(content, type)` once the type is known.
 */
export const createTemplateInputSchema = z
  .object({
    name: templateNameSchema,
    type: templateTypeInputSchema,
    description: templateDescriptionSchema.optional(),
    // Email subject; only stored for email types (resolver normalizes others to
    // null). Optional in the schema, but create/update reject a missing/empty
    // subject for email types (definition `hasSubject`).
    subject: templateSubjectSchema.optional(),
    content: templateDocumentSchema.optional(),
    styleConfiguration: templateStyleConfigurationSchema.optional(),
  })
  .strict();

export type CreateTemplateInput = z.infer<typeof createTemplateInputSchema>;

const UPDATE_TEMPLATE_FIELD_KEYS = [
  "name",
  "type",
  "description",
  "subject",
  "content",
  "styleConfiguration",
] as const;

/**
 * Patch-style update input: omitted fields are left unchanged; explicit `null`
 * clears nullable fields. `type` is immutable — the resolver rejects any change
 * (it stays in the schema only because the dashboard echoes it back on update).
 */
export const updateTemplateInputSchema = z
  .object({
    name: templateNameSchema.optional(),
    type: templateTypeInputSchema.optional(),
    description: templateDescriptionSchema.optional(),
    subject: templateSubjectSchema.optional(),
    content: templateDocumentSchema.optional(),
    styleConfiguration: templateStyleConfigurationSchema.nullable().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!UPDATE_TEMPLATE_FIELD_KEYS.some((key) => value[key] !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "Provide at least one field to update",
      });
    }
  });

export type UpdateTemplateInput = z.infer<typeof updateTemplateInputSchema>;

/**
 * Set/replace a template assignment for a slot. `templateType` is transformed to
 * the persisted value and the ids are uuid-validated. Slot rules (guestlist-level
 * briefing only, no segments yet) and template selectability are enforced in the
 * resolver.
 */
export const setTemplateAssignmentInputSchema = z
  .object({
    templateType: templateTypeInputSchema,
    guestlistId: z.uuid().nullish(),
    segmentId: z.uuid().nullish(),
    templateId: z.uuid().nullish(),
  })
  .strict();

export type SetTemplateAssignmentInput = z.infer<
  typeof setTemplateAssignmentInputSchema
>;
