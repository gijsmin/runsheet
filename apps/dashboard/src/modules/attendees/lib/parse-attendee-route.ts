/**
 * Detail drawer tabs for an attendee (design `DetailTabs`): Overview, Items,
 * Remarks, Activity. Overview keeps the assigned-items summary; the Items tab is
 * the fuller assigned-item viewer (0029 assign/remove/status only). Quick fields
 * and related attendees still live inside Overview (no standalone tab).
 */
export type AttendeeDrawerTab = "overview" | "items" | "remarks" | "activity";

/** Sentinel guestlist-scope slug for the unfiltered "all guestlists" list. */
export const ALL_GUESTLISTS_SLUG = "all";

/**
 * The open-attendee drawer target. Addressed by the rendered display id
 * (`CRW-12`) — not the UUID — so attendee URLs stay human-readable; the pane
 * resolves the display id back to the attendee record.
 */
export type AttendeeDrawerRoute =
  | { kind: "list" }
  | { kind: "attendee"; displayId: string; tab: AttendeeDrawerTab };

export type OpenAttendeeDrawerRoute = Exclude<
  AttendeeDrawerRoute,
  { kind: "list" }
>;

/**
 * Full attendee-surface route state parsed from the three generic drawer path
 * segments (`{-$drawerSegment}/{-$drawerDetailSegment}/{-$drawerTabSegment}` —
 * the shared drawer-route convention). For attendees the segments are, in order,
 * the guestlist scope slug (`all` or a guestlist slug), the attendee display id,
 * and the tab:
 *
 *   /attendees/all                   → all guestlists, no detail
 *   /attendees/crew                  → Crew list, no detail
 *   /attendees/all/CRW-12            → all guestlists, CRW-12 open on Overview
 *   /attendees/crew/CRW-12/remarks   → Crew list, CRW-12 open on Remarks
 *
 * The scope slug is independent of the open attendee, so opening a row keeps the
 * current scope (`all` stays `all`) and closing returns to that same list.
 */
export type AttendeeRouteState = {
  /** Guestlist scope slug: `ALL_GUESTLISTS_SLUG` for all, else a guestlist slug. */
  guestlistSlug: string;
  drawer: AttendeeDrawerRoute;
};

const TAB_SEGMENTS: readonly AttendeeDrawerTab[] = [
  "overview",
  "items",
  "remarks",
  "activity",
];

const isTabSegment = (value: string): value is AttendeeDrawerTab =>
  (TAB_SEGMENTS as readonly string[]).includes(value);

/**
 * Discriminates the attendee child-route params into the list scope + drawer
 * target. A missing first segment normalizes to the `all` scope. The second
 * segment is the attendee display id; the third is the tab (defaults to
 * `overview`). An unknown tab segment falls back to `overview` so a stale link
 * still opens the attendee rather than dropping the detail entirely.
 */
export const parseAttendeeRoute = (args: {
  drawerSegment?: string | undefined;
  drawerDetailSegment?: string | undefined;
  drawerTabSegment?: string | undefined;
}): AttendeeRouteState => {
  const guestlistSlug = args.drawerSegment ?? ALL_GUESTLISTS_SLUG;

  if (args.drawerDetailSegment === undefined) {
    return { guestlistSlug, drawer: { kind: "list" } };
  }

  const tab =
    args.drawerTabSegment !== undefined && isTabSegment(args.drawerTabSegment)
      ? args.drawerTabSegment
      : "overview";

  return {
    guestlistSlug,
    drawer: { kind: "attendee", displayId: args.drawerDetailSegment, tab },
  };
};

/** The active attendee display id for the current drawer route, or null. */
export const getAttendeeDrawerDisplayId = (
  route: AttendeeDrawerRoute,
): string | null => (route.kind === "attendee" ? route.displayId : null);
