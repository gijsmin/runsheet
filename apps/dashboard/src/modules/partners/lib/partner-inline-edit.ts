import type { InlineValidator } from "@/components/inline-edit";

/**
 * Inline-field validators for the partner Details tab. The committed value is a
 * clearable string (`null` clears the optional field); the name is required and
 * trimmed, mirroring `validatePartnerDraft` so inline edits and the create/edit
 * form agree.
 */

/** Required partner name: trimmed, non-empty. */
export const validateInlinePartnerName: InlineValidator<
  string,
  string | null
> = (draft) => {
  const value = draft.trim();
  if (value.length === 0) {
    return { ok: false, errorKey: "partners.validation.partnerNameRequired" };
  }
  return { ok: true, value };
};

/** Optional free text (website / email domain / phone / notes): empty ⇒ `null`. */
export const validateInlineOptionalText: InlineValidator<
  string,
  string | null
> = (draft) => {
  const value = draft.trim();
  return { ok: true, value: value.length === 0 ? null : value };
};

/** Required single-select (partner type): a real option is always chosen. */
export const validateInlineRequiredSelect: InlineValidator<
  string | null,
  string | null
> = (draft) => ({ ok: true, value: draft });
