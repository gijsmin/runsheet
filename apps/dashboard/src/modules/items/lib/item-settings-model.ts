import type { CreateItemMutation } from "@/graphql/mutations/create-item";
import type { UpdateItemMutation } from "@/graphql/mutations/update-item";
import type { VariablesOf } from "@/lib/graphql";
import {
  DEFAULT_ITEM_COLOR,
  DEFAULT_ITEM_ICON,
} from "@/modules/items/components/constants";
import type {
  ItemAppliesToMode,
  ItemAssignmentScope,
  ItemCategory,
  ItemDraft,
  ItemFilter,
  ItemQuantityLimitMode,
  ItemStatus,
  PerDateLimitEntry,
} from "@/modules/items/components/types";
import {
  assignmentFlagsFromScope,
  dateInputFromScope,
  dateScopeFromItem,
  guestlistInputFromScope,
  guestlistScopeFromItem,
  scopeFromAssignmentFlags,
} from "@/modules/items/lib/item-rule-form";
import { validateItemQuantityLimitForSubmit } from "@/modules/items/lib/quantity-limit";

export type ItemSettingsRecord = {
  id: string;
  name: string;
  description: string | null;
  category: ItemCategory;
  appliesToMode: ItemAppliesToMode;
  assignmentScope: ItemAssignmentScope;
  quantityLimitMode: ItemQuantityLimitMode;
  quantityLimit: number | null;
  color: string | null;
  icon: string | null;
  status: ItemStatus;
  sortOrder: number;
  dates: readonly { id: string; name?: string | null }[];
  targetGuestlists: readonly { id: string; name?: string | null }[];
  dateLimits?: readonly {
    eventDate: { id: string };
    limit: number;
  }[];
};

export type ItemDisplayMetadata = {
  assignmentKey: ItemAssignmentScope;
  availabilityKind: "all_dates" | "specific_dates";
  availabilityCount: number;
  availabilityName: string | null;
  quantityMode: ItemQuantityLimitMode;
  quantityLimit: number | null;
};

/** Builds a fresh item draft with the default UI category, icon, color, and rules. */
export const emptyItemDraft = (): ItemDraft => ({
  name: "",
  description: "",
  category: "ACCESS",
  color: DEFAULT_ITEM_COLOR,
  icon: DEFAULT_ITEM_ICON,
  appliesToMode: "NOT_DATE_SPECIFIC",
  assignmentScope: "OPERATIONAL",
  assignableToAttendees: false,
  assignableToOrders: false,
  quantityLimitMode: "UNLIMITED",
  quantityLimit: null,
  dateScope: "all",
  selectedDateIds: [],
  guestlistScope: "all",
  selectedGuestlistIds: [],
  perDateLimits: [],
  eventDateIds: [],
  guestlistIds: [],
});

/** Converts a loaded item record into the editor draft shape. */
export const draftFromItem = (item: ItemSettingsRecord): ItemDraft => {
  const flags = assignmentFlagsFromScope(item.assignmentScope);
  const dates = dateScopeFromItem(item.dates);
  const guestlists = guestlistScopeFromItem(item.targetGuestlists);
  return {
    name: item.name,
    description: item.description ?? "",
    category: item.category,
    color: item.color ?? DEFAULT_ITEM_COLOR,
    icon: item.icon ?? DEFAULT_ITEM_ICON,
    appliesToMode: item.appliesToMode,
    assignmentScope: item.assignmentScope,
    assignableToAttendees: flags.attendees,
    assignableToOrders: flags.orders,
    quantityLimitMode: item.quantityLimitMode,
    quantityLimit: item.quantityLimit,
    dateScope: dates.scope,
    selectedDateIds: dates.selectedDateIds,
    guestlistScope: guestlists.scope,
    selectedGuestlistIds: guestlists.selectedGuestlistIds,
    perDateLimits: perDateLimitsFromItem(item),
    eventDateIds: dates.selectedDateIds,
    guestlistIds: guestlists.selectedGuestlistIds,
  };
};

/** Map server-side `item.dateLimits` to the form's per-date entries. */
const perDateLimitsFromItem = (
  item: ItemSettingsRecord,
): PerDateLimitEntry[] => {
  const limits = item.dateLimits ?? [];
  return limits
    .filter((entry) => entry.limit > 0)
    .map((entry) => ({ eventDateId: entry.eventDate.id, limit: entry.limit }));
};

/** Filters settings items by status and normalized search text. */
export const filterItemsForSettings = <TItem extends ItemSettingsRecord>(
  items: readonly TItem[],
  filter: ItemFilter,
  search: string,
): TItem[] => {
  const normalizedSearch = search.trim().toLocaleLowerCase();
  return items.filter((item) => {
    const statusMatches =
      filter === "all" ||
      item.status === (filter === "active" ? "ACTIVE" : "ARCHIVED");
    if (!statusMatches) return false;
    if (!normalizedSearch) return true;
    return getItemSearchText(item).includes(normalizedSearch);
  });
};

/** Derives the display metadata shared by item rows and the editor header. */
export const getItemDisplayMetadata = (
  item: ItemSettingsRecord,
): ItemDisplayMetadata => ({
  assignmentKey: item.assignmentScope,
  availabilityKind:
    item.appliesToMode === "NOT_DATE_SPECIFIC" ? "all_dates" : "specific_dates",
  availabilityCount: item.dates.length,
  availabilityName: item.dates[0]?.name?.trim() || item.dates[0]?.id || null,
  quantityMode: item.quantityLimitMode,
  quantityLimit: item.quantityLimit,
});

/** Converts an item draft into the create mutation input payload. */
export const draftToCreateInput = (
  draft: ItemDraft,
): VariablesOf<typeof CreateItemMutation>["input"] => {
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

/** Converts an item draft into the update mutation input payload. */
export const draftToUpdateInput = (
  draft: ItemDraft,
): VariablesOf<typeof UpdateItemMutation>["input"] => {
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
const perDateLimitsForSubmit = (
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

const getItemSearchText = (item: ItemSettingsRecord): string =>
  [
    item.name,
    item.description ?? "",
    item.category,
    item.assignmentScope,
    item.quantityLimitMode,
    item.quantityLimit?.toString() ?? "",
    item.icon ?? "",
  ]
    .join(" ")
    .toLocaleLowerCase();

const normalizeNullableText = (value: string): string | null => {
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
const normalizedQuantityLimit = (draft: ItemDraft): number | null => {
  const result = validateItemQuantityLimitForSubmit(
    draft.quantityLimitMode,
    draft.quantityLimit,
  );
  return result.ok ? result.quantityLimit : null;
};
