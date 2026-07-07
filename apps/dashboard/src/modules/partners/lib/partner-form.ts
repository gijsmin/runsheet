import { normalizePartnerWebsite } from "@runsheet/validation";
import type { CreatePartnerInput } from "@/modules/partners/api/use-create-partner";
import type { CreatePartnerContactInput } from "@/modules/partners/api/use-create-partner-contact";
import type { PartnerType } from "@/modules/partners/lib/partner-types";

export type PartnerDraft = {
  name: string;
  type: PartnerType;
  website: string;
  emailDomain: string;
  phone: string;
  notes: string;
};

export type PartnerDraftSource = {
  name: string;
  type: PartnerType;
  website: string | null;
  emailDomain: string | null;
  phone: string | null;
  notes: string | null;
};

export type PartnerContactDraft = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  notes: string;
  isPrimary: boolean;
};

export type PartnerContactDraftSource = {
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  role: string | null;
  notes: string | null;
  isPrimary: boolean;
};

type DraftValidationResult =
  | { ok: true }
  | {
      ok: false;
      errorKey:
        | "partners.validation.partnerNameRequired"
        | "partners.validation.websiteInvalid"
        | "partners.validation.contactFirstNameRequired";
    };

export const emptyPartnerDraft = (): PartnerDraft => ({
  name: "",
  type: "AGENCY",
  website: "",
  emailDomain: "",
  phone: "",
  notes: "",
});

export const emptyContactDraft = (): PartnerContactDraft => ({
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  role: "",
  notes: "",
  isPrimary: false,
});

export const partnerDraftFromRecord = (
  record: PartnerDraftSource,
): PartnerDraft => ({
  name: record.name,
  type: record.type,
  website: record.website ?? "",
  emailDomain: record.emailDomain ?? "",
  phone: record.phone ?? "",
  notes: record.notes ?? "",
});

export const contactDraftFromRecord = (
  record: PartnerContactDraftSource,
): PartnerContactDraft => ({
  firstName: record.firstName,
  lastName: record.lastName ?? "",
  email: record.email ?? "",
  phone: record.phone ?? "",
  role: record.role ?? "",
  notes: record.notes ?? "",
  isPrimary: record.isPrimary,
});

/** Validates the partner draft before create/update submission. */
export const validatePartnerDraft = (
  draft: PartnerDraft,
): DraftValidationResult => {
  if (draft.name.trim().length === 0) {
    return { ok: false, errorKey: "partners.validation.partnerNameRequired" };
  }
  if (!isValidPartnerWebsite(draft.website)) {
    return { ok: false, errorKey: "partners.validation.websiteInvalid" };
  }
  return { ok: true };
};

/**
 * A partner website is optional, but when present it must parse to an http(s)
 * URL with a dotted host. `new URL("https://notaurl")` succeeds with a bare
 * single-label host, so the dot check is what rejects inputs like "notaurl".
 */
const isValidPartnerWebsite = (value: string): boolean => {
  const normalized = normalizePartnerWebsite(value);
  if (normalized === null) return true;
  try {
    const url = new URL(normalized);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname.includes(".")
    );
  } catch {
    return false;
  }
};

/** Validates the partner contact draft before create/update submission. */
export const validatePartnerContactDraft = (
  draft: PartnerContactDraft,
): DraftValidationResult =>
  draft.firstName.trim().length > 0
    ? { ok: true }
    : { ok: false, errorKey: "partners.validation.contactFirstNameRequired" };

export const partnerDraftToMutationInput = (
  draft: PartnerDraft,
): CreatePartnerInput => {
  // Persist a scheme-qualified URL so the saved value renders as a working
  // outbound link, not a broken relative href.
  const website = normalizePartnerWebsite(draft.website);
  return {
    name: draft.name.trim(),
    type: draft.type,
    ...(website === null ? {} : { website }),
    ...optionalString("emailDomain", draft.emailDomain),
    ...optionalString("phone", draft.phone),
    ...optionalString("notes", draft.notes),
  };
};

export const contactDraftToMutationInput = (
  draft: PartnerContactDraft,
): CreatePartnerContactInput => ({
  firstName: draft.firstName.trim(),
  ...optionalString("lastName", draft.lastName),
  ...optionalString("email", draft.email),
  ...optionalString("phone", draft.phone),
  ...optionalString("role", draft.role),
  ...optionalString("notes", draft.notes),
  isPrimary: draft.isPrimary,
});

const optionalString = <TKey extends string>(
  key: TKey,
  value: string,
): Partial<Record<TKey, string>> => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? ({ [key]: trimmed } as Record<TKey, string>) : {};
};
