import { z } from "zod";
import { partnerTypeInputSchema } from "./enums";
import {
  partnerEmailDomainSchema,
  partnerNameSchema,
  partnerNotesSchema,
  partnerPhoneSchema,
  partnerWebsiteSchema,
} from "./primitives";

export const createPartnerInputSchema = z
  .object({
    name: partnerNameSchema,
    type: partnerTypeInputSchema,
    website: partnerWebsiteSchema.optional(),
    emailDomain: partnerEmailDomainSchema.optional(),
    phone: partnerPhoneSchema.optional(),
    notes: partnerNotesSchema.optional(),
  })
  .strict();
export type CreatePartnerInput = z.infer<typeof createPartnerInputSchema>;

const UPDATE_PARTNER_FIELD_KEYS = [
  "name",
  "type",
  "website",
  "emailDomain",
  "phone",
  "notes",
] as const;

export const updatePartnerInputSchema = z
  .object({
    name: partnerNameSchema.optional(),
    type: partnerTypeInputSchema.optional(),
    website: partnerWebsiteSchema.optional(),
    emailDomain: partnerEmailDomainSchema.optional(),
    phone: partnerPhoneSchema.optional(),
    notes: partnerNotesSchema.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (!UPDATE_PARTNER_FIELD_KEYS.some((key) => value[key] !== undefined)) {
      ctx.addIssue({
        code: "custom",
        message: "Provide at least one field to update",
      });
    }
  });
export type UpdatePartnerInput = z.infer<typeof updatePartnerInputSchema>;
