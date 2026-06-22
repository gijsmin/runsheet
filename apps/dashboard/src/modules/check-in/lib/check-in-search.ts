/**
 * URL-backed state for the check-in surface. The route owns the stable list
 * state (active operational date + search); the selected attendee is carried by
 * the `{-$attendeeId}` path param (its display id), and transient UI (composer
 * open, stepper value) stays in local state.
 */

export type CheckInSearch = {
  /** Active operational check-in date id; null falls back to the computed default. */
  date: string | null;
  q: string;
};

export const DEFAULT_CHECK_IN_SEARCH: CheckInSearch = {
  date: null,
  q: "",
};

/** Validates raw route search params into the canonical check-in state. */
export const parseCheckInSearch = (
  search: Record<string, unknown>,
): CheckInSearch => ({
  date: readString(search.date) ?? DEFAULT_CHECK_IN_SEARCH.date,
  q: readString(search.q) ?? DEFAULT_CHECK_IN_SEARCH.q,
});

const readString = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;
