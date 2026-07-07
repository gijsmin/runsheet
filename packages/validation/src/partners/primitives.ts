import { z } from "zod";

const PARTNER_NAME_MAX = 120;
const PARTNER_NOTES_MAX = 2000;
const PARTNER_WEBSITE_MAX = 2048;
const PARTNER_EMAIL_DOMAIN_MAX = 253;
const PARTNER_PHONE_MAX = 40;

/** Trims a partner website and prefixes `https://` when no scheme is present; null when empty. */
export const normalizePartnerWebsite = (value: string): string | null => {
  // Strip leading slashes so a scheme-relative "//host" doesn't become the
  // malformed "https:////host".
  const trimmed = value.trim().replace(/^\/+/, "");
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
  // `hostname` requires a dotted host, rejecting single-label inputs like
  // "notaurl" or "localhost" that `z.url()` alone accepts.
  .pipe(
    z.url({ hostname: /\./, error: "Enter a valid website URL." }).nullable(),
  )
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
