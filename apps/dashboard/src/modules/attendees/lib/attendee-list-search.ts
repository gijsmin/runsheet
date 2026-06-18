import type { AttendeeStatusGroup } from "@/modules/attendees/lib/status-groups";
import { ATTENDEE_STATUS_GROUP_ORDER } from "@/modules/attendees/lib/status-groups";

/** Status filter value: a rendered status, or `all` for no status facet. */
export type AttendeeStatusFilter = "all" | AttendeeStatusGroup;

/**
 * URL-backed list state for the attendee surface. Drives the server-side
 * `AttendeesFilter` (status excluded from facet counts server-side); the text
 * search also feeds the display-ID lookup (spec 0029 §UI Notes). The guestlist
 * scope is NOT a search param — it is the `{guestlistSlug}` path segment, so the
 * list/detail URL stays clean (`/attendees/crew/CRW-12/remarks`).
 */
export type AttendeeListSearch = {
  search: string;
  status: AttendeeStatusFilter;
};

export const DEFAULT_ATTENDEE_LIST_SEARCH: AttendeeListSearch = {
  search: "",
  status: "all",
};

const STATUS_FILTER_VALUES: readonly AttendeeStatusFilter[] = [
  "all",
  ...ATTENDEE_STATUS_GROUP_ORDER,
];

/** Validates the route search params into the canonical list state. */
export const parseAttendeeListSearch = (
  search: Record<string, unknown>,
): AttendeeListSearch => ({
  search:
    readString(search.search) ??
    readString(search.q) ??
    DEFAULT_ATTENDEE_LIST_SEARCH.search,
  status:
    readEnum(search.status, STATUS_FILTER_VALUES) ??
    DEFAULT_ATTENDEE_LIST_SEARCH.status,
});

/** True when a non-default status facet or a search term is active. The
 *  guestlist scope lives in the path, so the caller ORs it in where needed. */
export const isAttendeeListFiltered = (search: AttendeeListSearch): boolean =>
  search.search.trim().length > 0 || search.status !== "all";

const readString = (value: unknown): string | undefined =>
  typeof value === "string" && value.length > 0 ? value : undefined;

const readEnum = <TValue extends string>(
  value: unknown,
  allowed: readonly TValue[],
): TValue | undefined =>
  typeof value === "string" && allowed.includes(value as TValue)
    ? (value as TValue)
    : undefined;
