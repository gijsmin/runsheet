import { z } from "zod";
import { partnerNotesSchema, partnerPhoneSchema } from "./primitives";

const PARTNER_CONTACT_FIRST_NAME_MAX = 80;
const PARTNER_CONTACT_LAST_NAME_MAX = 80;
const PARTNER_CONTACT_ROLE_MAX = 80;
const PARTNER_CONTACT_EMAIL_MAX = 320;

export const partnerContactFirstNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(PARTNER_CONTACT_FIRST_NAME_MAX);

export const partnerContactLastNameSchema = z
  .string()
  .trim()
  .transform((value) => (value.length === 0 ? null : value))
  .pipe(z.string().max(PARTNER_CONTACT_LAST_NAME_MAX).nullable())
  .nullable();

export const partnerContactRoleSchema = z
  .string()
  .trim()
  .transform((value) => (value.length === 0 ? null : value))
  .pipe(z.string().max(PARTNER_CONTACT_ROLE_MAX).nullable())
  .nullable();

export const partnerContactEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(PARTNER_CONTACT_EMAIL_MAX)
  .transform((value) => (value.length === 0 ? null : value))
  .pipe(z.email().nullable())
  .nullable();

export const createPartnerContactInputSchema = z
  .object({
    firstName: partnerContactFirstNameSchema,
    lastName: partnerContactLastNameSchema.optional(),
    role: partnerContactRoleSchema.optional(),
    email: partnerContactEmailSchema.optional(),
    phone: partnerPhoneSchema.optional(),
    notes: partnerNotesSchema.optional(),
    isPrimary: z.boolean().optional(),
  })
  .strict();
export type CreatePartnerContactInput = z.infer<
  typeof createPartnerContactInputSchema
>;

const UPDATE_PARTNER_CONTACT_FIELD_KEYS = [
  "firstName",
  "lastName",
  "role",
  "email",
  "phone",
  "notes",
  "isPrimary",
] as const;

export const updatePartnerContactInputSchema = z
  .object({
    firstName: partnerContactFirstNameSchema.optional(),
    lastName: partnerContactLastNameSchema.optional(),
    role: partnerContactRoleSchema.optional(),
    email: partnerContactEmailSchema.optional(),
    phone: partnerPhoneSchema.optional(),
    notes: partnerNotesSchema.optional(),
    isPrimary: z.boolean().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      !UPDATE_PARTNER_CONTACT_FIELD_KEYS.some((key) => value[key] !== undefined)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Provide at least one field to update",
      });
    }
  });
export type UpdatePartnerContactInput = z.infer<
  typeof updatePartnerContactInputSchema
>;
