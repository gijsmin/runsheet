import type { PartnerType } from "@/modules/partners/lib/partner-types";

/** Structural contact shape the row model reads. `PartnerRow["contacts"][number]`
 *  (a `PartnerContactFields` fragment) satisfies this, but keeping it structural
 *  lets the helper stay pure and unit-testable without GraphQL types. Name
 *  fields mirror the SDL nullability (`firstName`/`lastName`/`role` are
 *  nullable scalars). */
export type PartnerContactInput = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  role?: string | null;
  isPrimary: boolean;
  status: "ACTIVE" | "ARCHIVED";
};

/** Structural partner shape the row model reads (a `PartnerRow` satisfies it). */
export type PartnerInput = {
  id: string;
  name: string;
  type: PartnerType;
  status: "ACTIVE" | "ARCHIVED";
  website?: string | null;
  emailDomain?: string | null;
  updatedAt: string;
  contacts: readonly PartnerContactInput[];
};

/** Primary-contact display: the single active primary contact, or null. */
export type PartnerPrimaryContact = {
  name: string;
  role: string | null;
};

/** Normalized partner list row consumed by the table + filtering helpers. */
export type PartnerListRow = {
  id: string;
  name: string;
  type: PartnerType;
  status: "ACTIVE" | "ARCHIVED";
  /** Lowercased host of `website`, or null when absent/unparseable. */
  websiteHost: string | null;
  /** Raw website URL for the link `href`, or null. */
  website: string | null;
  emailDomain: string | null;
  updatedAt: string;
  /** Count of non-archived contacts. */
  activeContactCount: number;
  primaryContact: PartnerPrimaryContact | null;
};

/** Joins a contact's first + last name into a single display name. */
export const formatContactName = (contact: {
  firstName?: string | null;
  lastName?: string | null;
}): string =>
  [contact.firstName, contact.lastName].filter(Boolean).join(" ").trim();

/**
 * Extracts the host from a website value for compact display (e.g.
 * `https://www.northstar.com/x` → `northstar.com`). Falls back to a trimmed,
 * scheme/`www.`-stripped, path-less form when the URL does not parse. Returns
 * null for empty/unusable input.
 */
export const getWebsiteHost = (website: string | null | undefined): string => {
  const trimmed = website?.trim() ?? "";
  if (trimmed.length === 0) return "";
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const { hostname } = new URL(candidate);
    return stripWww(hostname);
  } catch {
    return stripWww(
      trimmed
        .replace(/^https?:\/\//i, "")
        .replace(/[/?#].*$/, "")
        .trim(),
    );
  }
};

const stripWww = (host: string): string =>
  host.replace(/^www\./i, "").toLocaleLowerCase();

/** Derives the active-primary contact (active + `isPrimary`), or null. */
export const getPrimaryContact = (
  contacts: readonly PartnerContactInput[],
): PartnerPrimaryContact | null => {
  const primary = contacts.find(
    (contact) => contact.isPrimary && contact.status === "ACTIVE",
  );
  if (!primary) return null;
  return {
    name: formatContactName(primary),
    role: primary.role?.trim() ? primary.role.trim() : null,
  };
};

/** Header summary for the active primary contact, avoiding dangling separators. */
export const getPrimaryContactSummary = (
  contacts: readonly PartnerContactInput[],
): string | undefined => {
  const primary = contacts.find(
    (contact) => contact.isPrimary && contact.status === "ACTIVE",
  );
  if (!primary) return undefined;

  const name = formatContactName(primary);
  const detail = primary.email?.trim() || primary.role?.trim() || "";
  if (name && detail) return `${name} · ${detail}`;
  return name || detail || undefined;
};

/** Counts non-archived contacts. */
export const getActiveContactCount = (
  contacts: readonly PartnerContactInput[],
): number => contacts.filter((contact) => contact.status === "ACTIVE").length;

/** Normalizes one partner into the list row model. */
export const toPartnerListRow = (partner: PartnerInput): PartnerListRow => {
  const host = getWebsiteHost(partner.website);
  return {
    id: partner.id,
    name: partner.name,
    type: partner.type,
    status: partner.status,
    websiteHost: host.length > 0 ? host : null,
    website: partner.website?.trim() ? partner.website.trim() : null,
    emailDomain: partner.emailDomain?.trim()
      ? partner.emailDomain.trim()
      : null,
    updatedAt: partner.updatedAt,
    activeContactCount: getActiveContactCount(partner.contacts),
    primaryContact: getPrimaryContact(partner.contacts),
  };
};

/** Normalizes the loaded partner list into row models. */
export const toPartnerListRows = (
  partners: readonly PartnerInput[],
): PartnerListRow[] => partners.map(toPartnerListRow);
