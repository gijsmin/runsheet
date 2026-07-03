import { readEnumParam, readStringParam } from "@/lib/search-param-readers";
import type { ItemFilter } from "@/modules/items/components/types";

/**
 * URL-backed list state for the Settings → Items surface. Mirrors
 * `attendee-list-search.ts`: the route owns `validateSearch`, this pure parser
 * validates the raw params into the canonical `{ filter, search }` shape. The
 * selected-item editor scope lives in the `{-$itemId}` path segment, so only
 * the list filter + free-text search live in the query string.
 */
export type ItemListSearch = {
  filter: ItemFilter;
  search: string;
};

export const DEFAULT_ITEM_LIST_SEARCH: ItemListSearch = {
  filter: "active",
  search: "",
};

const ITEM_FILTER_VALUES: readonly ItemFilter[] = ["active", "archived", "all"];

/** Validates the route search params into the canonical list state. */
export const parseItemListSearch = (
  search: Record<string, unknown>,
): ItemListSearch => ({
  filter:
    readEnumParam(search.filter, ITEM_FILTER_VALUES) ??
    DEFAULT_ITEM_LIST_SEARCH.filter,
  search:
    readStringParam(search.search) ??
    readStringParam(search.q) ??
    DEFAULT_ITEM_LIST_SEARCH.search,
});
