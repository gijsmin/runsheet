import type { useTranslation } from "@runsheet/i18n";
import { DEFAULT_COLOR_PICKER_PALETTE } from "@runsheet/ui/components/forms/colorpicker";
import type { Resolver, UseFormReturn } from "react-hook-form";
import { coerceAppError } from "@/lib/app-error";
import type {
  CreateGuestlistInput,
  GuestlistRecord,
  UpdateGuestlistInput,
} from "@/modules/guestlists/api/use-guestlists";

type Translate = ReturnType<typeof useTranslation>;

const defaultColor = DEFAULT_COLOR_PICKER_PALETTE[0] ?? "#5E6AD2";

export type GuestlistDraft = {
  name: string;
  slug: string;
  codePrefix: string;
  description: string;
  color: string;
  /** Selected briefing-page template id, or null when none is selected. */
  briefingTemplateId: string | null;
};

export type GuestlistErrors = Partial<
  Record<"name" | "slug" | "codePrefix" | "form", string>
>;

/** Default-shaped draft for the create form. */
export const emptyGuestlistDraft = (): GuestlistDraft => ({
  name: "",
  slug: "",
  codePrefix: "",
  description: "",
  color: defaultColor,
  briefingTemplateId: null,
});

/** Map a server-side `GuestlistRecord` into an editable draft. */
export const draftFromGuestlist = (
  guestlist: GuestlistRecord,
): GuestlistDraft => ({
  name: guestlist.name,
  slug: guestlist.slug,
  codePrefix: guestlist.codePrefix,
  description: guestlist.description ?? "",
  color: guestlist.color ?? defaultColor,
  briefingTemplateId: guestlist.briefingTemplateId ?? null,
});

/** Build a `CreateGuestlistInput` from a validated draft. */
export const draftToCreateInput = (
  draft: GuestlistDraft,
): CreateGuestlistInput => ({
  name: draft.name.trim(),
  ...(draft.slug.trim().length > 0 ? { slug: draft.slug.trim() } : {}),
  ...(draft.codePrefix.trim().length > 0
    ? { codePrefix: draft.codePrefix.trim() }
    : {}),
  description: nullableTrim(draft.description),
  color: draft.color,
  briefingTemplateId: draft.briefingTemplateId,
});

/** Build an `UpdateGuestlistInput` from a validated draft. */
export const draftToUpdateInput = (
  draft: GuestlistDraft,
): UpdateGuestlistInput => ({
  name: draft.name.trim(),
  slug: draft.slug.trim(),
  codePrefix: draft.codePrefix.trim(),
  description: nullableTrim(draft.description),
  color: draft.color,
  briefingTemplateId: draft.briefingTemplateId,
});

/** Validate a draft and return per-field error message keys. */
export const validateGuestlistDraft = (
  draft: GuestlistDraft,
  t: Translate,
): GuestlistErrors => {
  const errors: GuestlistErrors = {};
  if (draft.name.trim().length === 0) {
    errors.name = t("guestlists.errors.nameRequired");
  }
  const trimmedPrefix = draft.codePrefix.trim();
  if (trimmedPrefix.length === 0) {
    errors.codePrefix = t("guestlists.errors.prefixRequired");
  } else if (trimmedPrefix.length !== 3) {
    errors.codePrefix = t("guestlists.errors.prefixLength");
  } else if (!/^[A-Z0-9]{3}$/.test(trimmedPrefix.toUpperCase())) {
    errors.codePrefix = t("guestlists.errors.prefixInvalid");
  }
  if (
    draft.slug.trim().length > 0 &&
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(draft.slug.trim())
  ) {
    errors.slug = t("guestlists.errors.slugInvalid");
  }
  return errors;
};

/** Map a server error into a `GuestlistErrors` shape for the detail panel. */
export const mapGuestlistError = (
  error: unknown,
  t: Translate,
): GuestlistErrors => {
  const appError = coerceAppError(error);
  const path = appError?.path?.[0];
  if (path === "name") {
    return { name: t("guestlists.errors.duplicateGuestlistName") };
  }
  if (path === "slug" || appError?.code === "SLUG_TAKEN") {
    return { slug: t("guestlists.errors.slugDuplicate") };
  }
  if (path === "codePrefix") {
    return { codePrefix: t("guestlists.errors.prefixDuplicate") };
  }
  return { form: t("guestlists.errors.unknown") };
};

/** react-hook-form `Resolver` wrapping `validateGuestlistDraft`. */
export const guestlistDraftResolver =
  (t: Translate): Resolver<GuestlistDraft> =>
  async (values) => {
    const errors = validateGuestlistDraft(values, t);
    const rhfErrors: Record<string, { type: string; message: string }> = {};
    if (errors.name) {
      rhfErrors.name = { type: "manual", message: errors.name };
    }
    if (errors.slug) {
      rhfErrors.slug = { type: "manual", message: errors.slug };
    }
    if (errors.codePrefix) {
      rhfErrors.codePrefix = { type: "manual", message: errors.codePrefix };
    }
    if (Object.keys(rhfErrors).length === 0) {
      return { values, errors: {} };
    }
    return { values: {}, errors: rhfErrors };
  };

/** Apply a `GuestlistErrors` shape (from `mapGuestlistError`) onto a react-hook-form instance. */
export const applyGuestlistErrorsToForm = (
  form: UseFormReturn<GuestlistDraft>,
  errors: GuestlistErrors,
): void => {
  if (errors.name) {
    form.setError("name", { type: "server", message: errors.name });
  }
  if (errors.slug) {
    form.setError("slug", { type: "server", message: errors.slug });
  }
  if (errors.codePrefix) {
    form.setError("codePrefix", { type: "server", message: errors.codePrefix });
  }
  if (errors.form) {
    form.setError("root", { type: "server", message: errors.form });
  }
};

const nullableTrim = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};
