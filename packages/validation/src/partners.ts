import { z } from "zod";

export const partnerTypeValues = [
  "artist",
  "agency",
  "crew_company",
  "supplier",
  "sponsor",
  "press",
  "security",
  "hospitality",
  "volunteer_organization",
  "other",
] as const;
export type PartnerType = (typeof partnerTypeValues)[number];

export const partnerStatusValues = ["active", "archived"] as const;
export type PartnerStatus = (typeof partnerStatusValues)[number];

export const partnerContactStatusValues = ["active", "archived"] as const;
export type PartnerContactStatus = (typeof partnerContactStatusValues)[number];

const PARTNER_NAME_MAX = 120;
const PARTNER_NOTES_MAX = 2000;
const PARTNER_WEBSITE_MAX = 2048;
const PARTNER_EMAIL_DOMAIN_MAX = 253;
const PARTNER_PHONE_MAX = 40;
const PARTNER_CONTACT_FIRST_NAME_MAX = 80;
const PARTNER_CONTACT_LAST_NAME_MAX = 80;
const PARTNER_CONTACT_ROLE_MAX = 80;
const PARTNER_CONTACT_EMAIL_MAX = 320;

/** GraphQL SCREAMING_SNAKE partner type → persisted snake_case enum value. */
export const partnerTypeInputSchema = z
  .enum([
    "ARTIST",
    "AGENCY",
    "CREW_COMPANY",
    "SUPPLIER",
    "SPONSOR",
    "PRESS",
    "SECURITY",
    "HOSPITALITY",
    "VOLUNTEER_ORGANIZATION",
    "OTHER",
  ])
  .transform((value): PartnerType => value.toLowerCase() as PartnerType);

/** GraphQL SCREAMING_SNAKE partner status → persisted snake_case enum value. */
export const partnerStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform((value): PartnerStatus => value.toLowerCase() as PartnerStatus);

/** Trims a partner website and prefixes `https://` when no scheme is present; null when empty. */
export const normalizePartnerWebsite = (value: string): string | null => {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

/** Trims/lowercases an email domain and strips a leading `@`; null when empty. */
export const normalizePartnerEmailDomain = (value: string): string | null => {
  let domain = value.trim().toLowerCase();
  if (domain.startsWith("@")) domain = domain.slice(1).trim();
  return domain.length === 0 ? null : domain;
};

/** Trims a phone number; null when empty. */
export const normalizePartnerPhone = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
};

export const partnerNameSchema = z.string().trim().min(1).max(PARTNER_NAME_MAX);

export const partnerNotesSchema = z
  .string()
  .trim()
  .transform((value) => (value.length === 0 ? null : value))
  .pipe(z.string().max(PARTNER_NOTES_MAX).nullable())
  .nullable();

export const partnerWebsiteSchema = z
  .string()
  .trim()
  .max(PARTNER_WEBSITE_MAX)
  .transform((value) => normalizePartnerWebsite(value))
  .pipe(z.url().nullable())
  .nullable();

export const partnerEmailDomainSchema = z
  .string()
  .trim()
  .max(PARTNER_EMAIL_DOMAIN_MAX)
  .transform((value) => normalizePartnerEmailDomain(value))
  .pipe(
    z
      .string()
      .regex(/^[a-z0-9.-]+$/, "email domain must be a valid domain")
      .nullable(),
  )
  .nullable();

export const partnerPhoneSchema = z
  .string()
  .trim()
  .max(PARTNER_PHONE_MAX)
  .transform((value) => normalizePartnerPhone(value))
  .nullable();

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
