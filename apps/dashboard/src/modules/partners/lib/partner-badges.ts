import type { TranslationKey } from "@runsheet/i18n";
import type { StatusBadgeTone } from "@runsheet/ui/components/data-display/status-badge";
import type { PartnerType } from "@/modules/partners/lib/partner-types";

/** i18n key (under `partners.types.*`) for a partner type label. */
export const partnerTypeLabelKey = (type: PartnerType): TranslationKey =>
  PARTNER_TYPE_KEY[type];

const PARTNER_TYPE_KEY: Record<PartnerType, TranslationKey> = {
  AGENCY: "partners.types.agency",
  CREW_COMPANY: "partners.types.crewCompany",
  SECURITY: "partners.types.security",
  PRESS: "partners.types.press",
  HOSPITALITY: "partners.types.hospitality",
  SUPPLIER: "partners.types.supplier",
  SPONSOR: "partners.types.sponsor",
  ARTIST: "partners.types.artist",
  VOLUNTEER_ORGANIZATION: "partners.types.volunteerOrganization",
  OTHER: "partners.types.other",
};

/**
 * Token-only dot color for a partner type badge (design `partners-list.png`).
 * Uses the v2.5 status palette purely as a categorical accent for the type
 * label dot — these never encode lifecycle status (that is the STATUS badge).
 */
export const partnerTypeDotClass = (type: PartnerType): string =>
  PARTNER_TYPE_DOT[type];

const PARTNER_TYPE_DOT: Record<PartnerType, string> = {
  AGENCY: "bg-status-purple",
  CREW_COMPANY: "bg-brand",
  SECURITY: "bg-status-red",
  PRESS: "bg-status-orange",
  HOSPITALITY: "bg-status-purple",
  SUPPLIER: "bg-status-green",
  SPONSOR: "bg-status-yellow",
  ARTIST: "bg-brand",
  VOLUNTEER_ORGANIZATION: "bg-status-green",
  OTHER: "bg-status-gray",
};

/** Status badge tone for a partner lifecycle status. */
export const partnerStatusTone = (
  status: "ACTIVE" | "ARCHIVED",
): StatusBadgeTone => (status === "ACTIVE" ? "success" : "neutral");
