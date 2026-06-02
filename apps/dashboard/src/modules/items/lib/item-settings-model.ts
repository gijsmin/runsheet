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
  dateScopeFromItem,
  guestlistScopeFromItem,
} from "@/modules/items/lib/item-rule-form";
import { draftToItemMutationInput } from "./item-command-input";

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
): VariablesOf<typeof CreateItemMutation>["input"] =>
  draftToItemMutationInput(draft);

/** Converts an item draft into the update mutation input payload. */
export const draftToUpdateInput = (
  draft: ItemDraft,
): VariablesOf<typeof UpdateItemMutation>["input"] =>
  draftToItemMutationInput(draft);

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
