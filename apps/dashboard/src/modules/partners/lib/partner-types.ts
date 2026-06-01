/**
 * The 10 `PartnerType` enum values, in picker order. The enum and Type picker
 * must include all 10 even though the `create-partner.png` mockup is
 * illustrative (Task 01 decision). Kept as a local tuple so the filtering /
 * row-model helpers stay pure and unit-testable without importing GraphQL
 * types; a compile-time check in `use-partners` asserts it matches the SDL enum.
 */
export const PARTNER_TYPE_VALUES = [
  "AGENCY",
  "CREW_COMPANY",
  "SECURITY",
  "PRESS",
  "HOSPITALITY",
  "SUPPLIER",
  "SPONSOR",
  "ARTIST",
  "VOLUNTEER_ORGANIZATION",
  "OTHER",
] as const;

export type PartnerType = (typeof PARTNER_TYPE_VALUES)[number];
