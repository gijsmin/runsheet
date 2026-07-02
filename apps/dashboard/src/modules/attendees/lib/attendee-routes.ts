/**
 * Pure string/segment routing helpers for the dedicated attendee surfaces (list,
 * create, full-page detail). The guestlist scope (`all` or a slug) is the
 * `{-$guestlistSlug}` segment. No router import so these stay cycle-free.
 */

/** Sentinel guestlist-scope slug for the unfiltered "all guestlists" list. */
export const ALL_GUESTLISTS_SLUG = "all";

/** A missing `{-$guestlistSlug}` segment normalizes to the `all` scope. */
export const normalizeGuestlistSlug = (slug?: string): string =>
  slug ?? ALL_GUESTLISTS_SLUG;

export type AttendeeDetailTab = "overview" | "remarks" | "history";

/**
 * URL `{-$tab}` segment ↔ tab. Overview has no segment; History is addressed as
 * `activity` in the URL while the UI label stays "History". Any unknown segment
 * parses to `overview` (see `parseAttendeeDetailTab`).
 */
const TAB_BY_SEGMENT: Record<string, AttendeeDetailTab> = {
  remarks: "remarks",
  activity: "history",
};

const SEGMENT_BY_TAB: Record<AttendeeDetailTab, string | undefined> = {
  overview: undefined,
  remarks: "remarks",
  history: "activity",
};

/**
 * Parses the optional `{-$tab}` segment into a tab. A missing or unknown segment
 * falls back to `overview`, so a stale link still opens the attendee on Overview
 * rather than dropping the detail.
 */
export const parseAttendeeDetailTab = (segment?: string): AttendeeDetailTab => {
  const tab = segment === undefined ? undefined : TAB_BY_SEGMENT[segment];
  return tab ?? "overview";
};

/** The `{-$tab}` path segment for a tab (`undefined` for Overview). */
export const getAttendeeDetailTabSegment = (
  tab: AttendeeDetailTab,
): string | undefined => SEGMENT_BY_TAB[tab];

/**
 * Typed `to` targets for the dedicated attendee routes (single source of truth;
 * kept in sync with the generated route tree). All share `{ workspaceSlug,
 * eventSlug }`; the list/create/detail add `guestlistSlug`, and detail adds
 * `attendeeId` + optional `tab`.
 */
export const ATTENDEES_LIST_TO =
  "/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug" as const;
export const ATTENDEES_CREATE_TO =
  "/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug/new" as const;
export const ATTENDEES_DETAIL_TO =
  "/$workspaceSlug/events/$eventSlug/attendees/$guestlistSlug/$attendeeId/{-$tab}" as const;
