import { formatEventDate } from "@/features/attendees/lib/format-event-date";

export type EventDateRow = {
  id: string;
  startsAt: string;
  endsAt: string;
  name: string | null;
};

const calendarDay = (iso: string, timezone: string): string => {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      day: "2-digit",
      month: "2-digit",
      timeZone: timezone,
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return new Date(iso).toISOString().slice(0, 10);
  }
};

/** True when `now` falls inside the date's window or on its calendar day, in the event timezone. */
export const isEventDateToday = (
  date: Pick<EventDateRow, "startsAt" | "endsAt">,
  timezone: string,
  now: Date,
): boolean => {
  const nowMs = now.getTime();
  const startsMs = Date.parse(date.startsAt);
  const endsMs = Date.parse(date.endsAt);
  if (
    Number.isFinite(startsMs) &&
    Number.isFinite(endsMs) &&
    nowMs >= startsMs &&
    nowMs <= endsMs
  ) {
    return true;
  }
  return (
    calendarDay(date.startsAt, timezone) ===
    calendarDay(now.toISOString(), timezone)
  );
};

/**
 * Which date the list should open on: the one happening now, else the next
 * upcoming, else the first. `null` only for an event with zero dates.
 */
export const resolveDefaultEventDateId = (
  dates: readonly EventDateRow[],
  timezone: string,
  now: Date,
): string | null => {
  const today = dates.find((date) => isEventDateToday(date, timezone, now));
  if (today) return today.id;
  const nowMs = now.getTime();
  const upcoming = dates.find((date) => Date.parse(date.startsAt) > nowMs);
  if (upcoming) return upcoming.id;
  return dates[0]?.id ?? null;
};

/** Display name for an event date — its internal name, else its formatted day. */
export const eventDateLabel = (
  date: Pick<EventDateRow, "name" | "startsAt">,
  timezone: string,
): string => date.name ?? formatEventDate(date.startsAt, timezone);
