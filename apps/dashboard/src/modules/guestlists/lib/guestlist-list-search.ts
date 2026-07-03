import { readEnumParam, readStringParam } from "@/lib/search-param-readers";
import type { GuestlistFilter } from "@/modules/guestlists/components/guestlist-list-panel";

/**
 * URL-backed list state for the Settings → Guestlists surface. Mirrors
 * `attendee-list-search.ts`: the route owns `validateSearch`, this pure parser
 * validates the raw params into the canonical `{ filter, search }` shape. The
 * selected-guestlist editor scope lives in the `{-$guestlistId}` path segment,
 * so only the list filter + free-text search live in the query string.
 */
export type GuestlistListSearch = {
  filter: GuestlistFilter;
  search: string;
};

export const DEFAULT_GUESTLIST_LIST_SEARCH: GuestlistListSearch = {
  filter: "active",
  search: "",
};

const GUESTLIST_FILTER_VALUES: readonly GuestlistFilter[] = [
  "active",
  "archived",
  "all",
];

/** Validates the route search params into the canonical list state. */
export const parseGuestlistListSearch = (
  search: Record<string, unknown>,
): GuestlistListSearch => ({
  filter:
    readEnumParam(search.filter, GUESTLIST_FILTER_VALUES) ??
    DEFAULT_GUESTLIST_LIST_SEARCH.filter,
  search:
    readStringParam(search.search) ??
    readStringParam(search.q) ??
    DEFAULT_GUESTLIST_LIST_SEARCH.search,
});
