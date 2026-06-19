/**
 * URL-backed state for the check-in surface, plus the pure mapping from those
 * UI segments to the server `CheckInRosterFilter` enums. The route owns the
 * stable list state (active date, search, segment, showing, guestlist, selected
 * attendee); transient UI (composer open, stepper value) stays in local state.
 */

/** Status strip on the queue. Maps to the server `checkInState` filter. */
export type CheckInSegment = "all" | "not-in" | "checked-in" | "issues";

/** "Showing" chip (multi-date only). Maps to the server `dateScope` filter. */
export type CheckInShowing = "everyone" | "attending" | "not-attending";

export type CheckInSearch = {
  /** Active operational check-in date id; null falls back to the computed default. */
  date: string | null;
  q: string;
  segment: CheckInSegment;
  showing: CheckInShowing;
  /** Guestlist id filter, or null for all. */
  guestlist: string | null;
  /** Selected attendee id, or null. */
  selected: string | null;
};

export const DEFAULT_CHECK_IN_SEARCH: CheckInSearch = {
  date: null,
  q: "",
  segment: "all",
  showing: "everyone",
  guestlist: null,
  selected: null,
};

const SEGMENT_VALUES: readonly CheckInSegment[] = [
  "all",
  "not-in",
  "checked-in",
  "issues",
];
const SHOWING_VALUES: readonly CheckInShowing[] = [
  "everyone",
  "attending",
  "not-attending",
];

/** Validates raw route search params into the canonical check-in state. */
export const parseCheckInSearch = (
  search: Record<string, unknown>,
): CheckInSearch => ({
  date: readString(search.date) ?? DEFAULT_CHECK_IN_SEARCH.date,
  q: readString(search.q) ?? DEFAULT_CHECK_IN_SEARCH.q,
  segment: readEnum(search.segment, SEGMENT_VALUES) ?? "all",
  showing: readEnum(search.showing, SHOWING_VALUES) ?? "everyone",
  guestlist: readString(search.guestlist) ?? DEFAULT_CHECK_IN_SEARCH.guestlist,
  selected: readString(search.selected) ?? DEFAULT_CHECK_IN_SEARCH.selected,
});

/** Maps the queue segment to the server check-in-state filter (null = no filter). */
export const segmentToCheckInState = (
  segment: CheckInSegment,
): "CHECKED_IN" | "NOT_CHECKED_IN" | "ISSUES" | null => {
  switch (segment) {
    case "not-in":
      return "NOT_CHECKED_IN";
    case "checked-in":
      return "CHECKED_IN";
    case "issues":
      return "ISSUES";
    case "all":
      return null;
  }
};

/** Maps the "Showing" chip to the server date-scope filter. */
export const showingToDateScope = (
  showing: CheckInShowing,
): "EVERYONE" | "ATTENDING" | "NOT_ATTENDING" => {
  switch (showing) {
    case "attending":
      return "ATTENDING";
    case "not-attending":
      return "NOT_ATTENDING";
    case "everyone":
      return "EVERYONE";
  }
};

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

const readEnum = <TValue extends string>(
  value: unknown,
  allowed: readonly TValue[],
): TValue | null =>
  typeof value === "string" && allowed.includes(value as TValue)
    ? (value as TValue)
    : null;
