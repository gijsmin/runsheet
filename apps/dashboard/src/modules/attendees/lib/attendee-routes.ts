/**
 * Routing helpers for the dedicated attendee surfaces: the list
 * (`/attendees/{guestlistSlug}`), the create pane (`/attendees/{guestlistSlug}/new`),
 * and the full-page detail (`/attendees/{guestlistSlug}/{attendeeId}/{tab}`). The
 * guestlist scope (`all` or a guestlist slug) is the `{-$guestlistSlug}` path
 * segment; the attendee detail is its own page (not a drawer), addressed by the
 * rendered display id (`CRW-12`). Pure string/segment helpers — no router import —
 * so they stay unit-testable and free of cycles.
 */

/** Sentinel guestlist-scope slug for the unfiltered "all guestlists" list. */
export const ALL_GUESTLISTS_SLUG = "all";

/** A missing `{-$guestlistSlug}` segment normalizes to the `all` scope. */
export const normalizeGuestlistSlug = (slug?: string): string =>
  slug ?? ALL_GUESTLISTS_SLUG;

/**
 * Reserved guestlist slug that addresses the create pane (`/attendees/crew/new`).
 * Excluded as a real guestlist slug elsewhere; a static route segment so it
 * always wins over the `$attendeeId` detail route.
 */
export const CREATE_ATTENDEE_SEGMENT = "new";

/**
 * Attendee detail tabs (full-page `AttendeeDetailPage`): Overview is the main
 * operational page (attendee details, attending dates, and the assigned-items
 * allocation matrix); Notes is the internal remarks; History is the activity
 * timeline. The former Items tab folded into Overview — a stale `/items` URL
 * redirects to the overview route (see the route's `beforeLoad`).
 */
export type AttendeeDetailTab = "overview" | "notes" | "history";

/**
 * URL `{-$tab}` segment ↔ tab. Overview has no segment. History is addressed as
 * `activity` in the URL (the app convention) while the UI label stays "History".
 * The removed `items` segment is intentionally absent, so `parseAttendeeDetailTab`
 * treats it as unknown → `overview` (the route also rewrites the URL).
 */
const TAB_BY_SEGMENT: Record<string, AttendeeDetailTab> = {
  notes: "notes",
  activity: "history",
};

const SEGMENT_BY_TAB: Record<AttendeeDetailTab, string | undefined> = {
  overview: undefined,
  notes: "notes",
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
