import { calendarDayKey } from "@/lib/format-date";

// Dashboard locale selection is not exposed yet, so remark timestamps stay
// English (en-US); the instant itself is rendered in the event's timezone.
const timeFormat = (timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  });

const dateFormat = (timeZone: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  });

/**
 * Formats a remark timestamp for the drawer rows as `Today · 14:08` for same-day
 * remarks and `Jun 13 · 16:47` otherwise. The instant and the same-day check are
 * both evaluated in `timeZone` (the event's zone) so the label matches the rest
 * of attendee detail. `now`/`todayLabel` are injectable for localization and
 * deterministic tests.
 */
export const formatRemarkTimestamp = (
  value: string,
  timeZone: string,
  now: Date = new Date(),
  todayLabel = "Today",
): string => {
  const date = new Date(value);
  const time = timeFormat(timeZone).format(date);
  const datePart =
    calendarDayKey(date, timeZone) === calendarDayKey(now, timeZone)
      ? todayLabel
      : dateFormat(timeZone).format(date);
  return `${datePart} · ${time}`;
};
