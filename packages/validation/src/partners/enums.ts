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

/** GraphQL SCREAMING_SNAKE partner type -> persisted snake_case enum value. */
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

/** GraphQL SCREAMING_SNAKE partner status -> persisted snake_case enum value. */
export const partnerStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform((value): PartnerStatus => value.toLowerCase() as PartnerStatus);
