import type {
  ItemDraft,
  PerDateLimitEntry,
} from "@/modules/items/components/types";
import {
  dateInputFromScope,
  guestlistInputFromScope,
  scopeFromAssignmentFlags,
} from "@/modules/items/lib/item-rule-form";
import { validateItemQuantityLimitForSubmit } from "@/modules/items/lib/quantity-limit";

export type ItemMutationInputPayload = {
  name: string;
  description: string | null;
  category: ItemDraft["category"];
  appliesToMode: ItemDraft["appliesToMode"];
  assignmentScope: ItemDraft["assignmentScope"];
  quantityLimitMode: ItemDraft["quantityLimitMode"];
  quantityLimit: number | null;
  color: string | null;
  icon: string | null;
  eventDateIds: string[];
  guestlistIds: string[];
  perDateLimits?: PerDateLimitEntry[];
};

export const draftToItemMutationInput = (
  draft: ItemDraft,
): ItemMutationInputPayload => {
  const dateInput = dateInputFromScope(draft.dateScope, draft.selectedDateIds);
  const guestlistInput = guestlistInputFromScope(
    draft.guestlistScope,
    draft.selectedGuestlistIds,
    draft.assignableToAttendees,
  );
  const assignmentScope = scopeFromAssignmentFlags({
    attendees: draft.assignableToAttendees,
    orders: draft.assignableToOrders,
  });
  const perDateLimits = perDateLimitsForSubmit(draft);
  return {
    name: draft.name.trim(),
    description: normalizeNullableText(draft.description),
    category: draft.category,
    appliesToMode: dateInput.appliesToMode,
    assignmentScope,
    quantityLimitMode: draft.quantityLimitMode,
    quantityLimit: normalizedQuantityLimit(draft),
    color: draft.color,
    icon: draft.icon,
    eventDateIds: dateInput.eventDateIds,
    guestlistIds: guestlistInput.guestlistIds,
    ...(perDateLimits ? { perDateLimits } : {}),
  };
};

/**
 * Returns the `perDateLimits` payload value, or `undefined` when the input
 * key should be omitted entirely (mode !== PER_DATE).
 *
 * In PER_DATE mode this drops rows whose limit is `<= 0` and any row whose
 * date is no longer in scope (selected-date mode with the date unchecked).
 * An empty array stays — Decision A — and the backend keeps the mode with
 * zero rows.
 */
export const perDateLimitsForSubmit = (
  draft: ItemDraft,
): PerDateLimitEntry[] | undefined => {
  if (draft.quantityLimitMode !== "PER_DATE") return undefined;
  const allowed =
    draft.dateScope === "all" ? null : new Set(draft.selectedDateIds);
  return draft.perDateLimits
    .filter((entry) => entry.limit > 0)
    .filter((entry) => allowed === null || allowed.has(entry.eventDateId))
    .map((entry) => ({ eventDateId: entry.eventDateId, limit: entry.limit }));
};

export const normalizeNullableText = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

/**
 * Sanitises the draft's `quantityLimit` against `quantityLimitMode` so the
 * payload never ships a known-invalid pair (e.g. `UNLIMITED` with a stale
 * numeric limit). When the pair is inconsistent in a way the form layer
 * should have caught (`TOTAL` without a positive limit), this falls back to
 * `null` — the form's submit guard surfaces the typed error before reaching
 * this point.
 */
export const normalizedQuantityLimit = (draft: ItemDraft): number | null => {
  const result = validateItemQuantityLimitForSubmit(
    draft.quantityLimitMode,
    draft.quantityLimit,
  );
  return result.ok ? result.quantityLimit : null;
};
