import type { useTranslation } from "@runsheet/i18n";
import type { FieldErrors, Resolver, UseFormReturn } from "react-hook-form";
import { coerceAppError } from "@/lib/app-error";
import type { ItemDraft, ItemTab } from "@/modules/items/components/types";

type Translate = ReturnType<typeof useTranslation>;

type ItemErrorField =
  | "name"
  | "form"
  | "availability"
  | "quantityLimit"
  | "perDateLimits"
  | "guestlists";

type ItemErrors = Partial<Record<ItemErrorField, string>>;

/**
 * Per-field validation for an item draft. Covers the Details name guard plus
 * the four Rules-tab sections (assignment is always derivable so it has no
 * "required" error).
 */
export const validateItemDraft = (
  draft: ItemDraft,
  t: Translate,
): ItemErrors => {
  const errors: ItemErrors = {};
  if (draft.name.trim().length === 0) {
    errors.name = t("items.validation.nameRequired");
  }
  if (draft.dateScope === "selected" && draft.selectedDateIds.length === 0) {
    errors.availability = t("items.rules.availability.selectedRequired");
  }
  if (draft.quantityLimitMode === "TOTAL") {
    if (
      draft.quantityLimit === null ||
      !Number.isSafeInteger(draft.quantityLimit) ||
      draft.quantityLimit <= 0
    ) {
      errors.quantityLimit = t("items.rules.limits.totalRequired");
    }
  }
  if (draft.quantityLimitMode === "PER_DATE") {
    const allowed =
      draft.dateScope === "all" ? null : new Set(draft.selectedDateIds);
    const invalid = draft.perDateLimits.find((entry) => {
      const inScope = allowed === null || allowed.has(entry.eventDateId);
      if (!inScope) return false;
      return !Number.isSafeInteger(entry.limit) || entry.limit <= 0;
    });
    if (invalid) {
      errors.perDateLimits =
        invalid.limit === 0
          ? t("items.rules.limits.perDateInvalidZero")
          : t("items.rules.limits.perDateInvalidValue");
    }
  }
  if (
    draft.assignableToAttendees &&
    draft.guestlistScope === "selected" &&
    draft.selectedGuestlistIds.length === 0
  ) {
    errors.guestlists = t("items.rules.guestlists.selectedRequired");
  }
  return errors;
};

/** Map an unknown thrown error to a form-shaped error object. */
export const mapItemError = (error: unknown, t: Translate): ItemErrors => {
  const appError = coerceAppError(error);
  // The items API only enforces a uniqueness constraint on `name` (per event),
  // so any CONFLICT from create/update is a duplicate-name error.
  if (appError?.code === "CONFLICT") {
    return { name: t("items.errors.duplicateItemName") };
  }
  if (appError?.code === "INVALID_INPUT" && appError.path?.[0] === "name") {
    return { name: t("items.validation.nameRequired") };
  }
  if (
    appError?.code === "ASSIGNED_ITEM_DATE_REQUIRED" ||
    appError?.code === "ASSIGNED_ITEM_DATE_UNAVAILABLE"
  ) {
    return {
      availability:
        appError.code === "ASSIGNED_ITEM_DATE_REQUIRED"
          ? t("items.errors.assignedItemDateRequired")
          : t("items.errors.assignedItemDateUnavailable"),
    };
  }
  if (appError?.code === "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE") {
    return {
      guestlists: t("items.errors.assignedItemGuestlistUnavailable"),
    };
  }
  if (appError?.code === "ASSIGNED_ITEM_SCOPE_UNAVAILABLE") {
    return {
      form: t("items.errors.assignedItemScopeUnavailable"),
    };
  }
  return { form: t("items.errors.unknown") };
};

/**
 * react-hook-form `Resolver` wrapping `validateItemDraft`. Only the `name`
 * field has a registered Controller in the Details tab; Rules-tab errors are
 * surfaced through Storybook-visible inline messages and a root-form
 * fallback so submit is blocked.
 */
export const itemDraftResolver =
  (t: Translate): Resolver<ItemDraft> =>
  async (values) => {
    const errors = validateItemDraft(values, t);
    const rhfErrors: Record<string, { type: string; message: string }> = {};
    if (errors.name) {
      rhfErrors.name = { type: "manual", message: errors.name };
    }
    const rootMessage =
      errors.availability ??
      errors.quantityLimit ??
      errors.perDateLimits ??
      errors.guestlists;
    if (rootMessage) {
      rhfErrors.root = { type: "manual", message: rootMessage };
    }
    if (Object.keys(rhfErrors).length === 0) {
      return { values, errors: {} };
    }
    return { values: {}, errors: rhfErrors };
  };

/** Returns the tab that owns the first invalid item draft section, when it is not the current details field. */
export const getInvalidItemDraftTab = (
  errors: FieldErrors<ItemDraft>,
): ItemTab | null => {
  if (errors.name) return null;
  return errors.root?.message ? "rules" : null;
};

/** Apply an `ItemErrors` shape onto a react-hook-form instance. */
export const applyItemErrorsToForm = (
  form: UseFormReturn<ItemDraft>,
  errors: ItemErrors,
): void => {
  if (errors.name) {
    form.setError("name", { type: "server", message: errors.name });
  }
  if (errors.form) {
    form.setError("root", { type: "server", message: errors.form });
    return;
  }
  const rulesMessage =
    errors.availability ??
    errors.quantityLimit ??
    errors.perDateLimits ??
    errors.guestlists;
  if (rulesMessage) {
    form.setError("root", { type: "server", message: rulesMessage });
  }
};
