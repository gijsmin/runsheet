/**
 * Shared, pure event-date behavior for the attendee surfaces (create, detail,
 * assigned-items matrix) and the future check-in date context.
 *
 * The whole feature keys off the event's date count, modelled as a three-state
 * {@link EventDateMode} so callers never special-case a nullable single id:
 * - `none`   → the event has no dates (edge state; UI stays safe, no selector).
 * - `single` → exactly one date; attendees implicitly attend it (no selector,
 *              the matrix collapses to one `Quantity` column).
 * - `multi`  → two or more dates; attendees pick ≥1 attending date and the
 *              matrix shows the `EVENT` (no-date) column plus the selected dates.
 *
 * No React / GraphQL — unit-tested directly. `EventDateOption` is the dashboard
 * view-model (no timestamp), so the timezone-aware check-in default takes its
 * own {@link CheckInDateOption} input (which carries `startsAt`).
 */

import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";

export type EventDateMode =
  | { type: "none" }
  | { type: "single"; dateId: string }
  | { type: "multi"; dateIds: string[] };

/**
 * Classifies the event's dates. `dates` is assumed pre-sorted (chronological),
 * as every dashboard caller builds it via `toEventDateOptions`; the `multi`
 * ids preserve that order.
 */
export const getEventDateMode = (
  dates: readonly EventDateOption[],
): EventDateMode => {
  const [first] = dates;
  if (!first) return { type: "none" };
  if (dates.length === 1) return { type: "single", dateId: first.id };
  return { type: "multi", dateIds: dates.map((date) => date.id) };
};

/** The attendee attending-dates selector is shown only for multi-date events. */
export const shouldShowAttendeeDateSelector = (mode: EventDateMode): boolean =>
  mode.type === "multi";

/** Selecting ≥1 attending date is required only for multi-date events. */
export const isAttendeeDateSelectionRequired = (mode: EventDateMode): boolean =>
  mode.type === "multi";

/**
 * The attendee's default attending dates on create:
 * - `none`   → `[]` (nothing to attend).
 * - `single` → the only date (implicit attendance; sent in the create payload).
 * - `multi`  → `[]` — the operator makes an explicit choice. We intentionally do
 *              not pre-select all dates so an attendee is never silently bound to
 *              every date; submit validation blocks an empty multi-date set.
 */
export const getDefaultAttendeeEventDateIds = (
  mode: EventDateMode,
): string[] => {
  switch (mode.type) {
    case "none":
      return [];
    case "single":
      return [mode.dateId];
    case "multi":
      return [];
  }
};

/**
 * Validates an attendee's attending-date selection. Only multi-date events can
 * fail (empty selection); single/none always pass (the date is implicit/absent).
 */
export const validateAttendeeEventDateSelection = (
  mode: EventDateMode,
  selectedDateIds: readonly string[],
): { ok: true } | { ok: false; reason: "required" } =>
  mode.type === "multi" && selectedDateIds.length === 0
    ? { ok: false, reason: "required" }
    : { ok: true };

/**
 * Minimal event-date shape for the check-in default. Carries `startsAt` (which
 * the dashboard `EventDateOption` lacks) so the default can be timezone-aware.
 */
export type CheckInDateOption = {
  id: string;
  /** ISO timestamp of the date's start. */
  startsAt: string;
  isShowDay?: boolean;
};

/** `YYYY-MM-DD` calendar day of `date` in `timeZone` (UTC when none given). */
const calendarDay = (date: Date, timeZone: string): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

/**
 * The active date a multi-date check-in should default to (single-select; this
 * is the *operational* date, distinct from the attendee's attending dates).
 *
 * Order: (1) the event date whose calendar day equals today in the event
 * timezone — preferring a show day when several fall on today; (2) else the
 * first upcoming show day; (3) else the first upcoming event date; (4) else the
 * first event date (everything is in the past). `none` → `null`; a single date
 * → that date.
 *
 * `timezone` is optional: when omitted, "today" and ordering are computed in UTC
 * consistently (documented for the caller). Uses `Intl` only — no date library.
 */
export const getDefaultCheckInDateId = (args: {
  eventDates: readonly CheckInDateOption[];
  now: Date;
  timezone?: string;
}): string | null => {
  const { eventDates, now } = args;
  const timeZone = args.timezone ?? "UTC";
  const [firstDate] = eventDates;
  if (!firstDate) return null;
  if (eventDates.length === 1) return firstDate.id;

  // Chronological order is the tie-breaker for "first upcoming" / "first date".
  const ordered = [...eventDates].sort(
    (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
  );
  const today = calendarDay(now, timeZone);
  const withDay = ordered.map((date) => ({
    date,
    day: calendarDay(new Date(date.startsAt), timeZone),
  }));

  // (1) Today — prefer a show day among same-day matches.
  const todays = withDay.filter((entry) => entry.day === today);
  const todayPick =
    todays.find((entry) => entry.date.isShowDay === true) ?? todays[0];
  if (todayPick) return todayPick.date.id;

  // (2)/(3) Upcoming (strictly after today) — first show day, else first.
  const upcoming = withDay.filter((entry) => entry.day > today);
  const upcomingPick =
    upcoming.find((entry) => entry.date.isShowDay === true) ?? upcoming[0];
  if (upcomingPick) return upcomingPick.date.id;

  // (4) Everything is in the past → the first event date.
  const [firstOrdered] = ordered;
  return firstOrdered ? firstOrdered.id : null;
};
