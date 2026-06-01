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
