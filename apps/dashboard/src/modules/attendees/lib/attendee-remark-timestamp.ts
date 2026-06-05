// Dashboard locale selection is not exposed yet, so note timestamps follow the
// current English-only dashboard behavior.
const NOTE_TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const NOTE_DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

const isSameCalendarDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/**
 * Formats a note's created/updated timestamp for the drawer rows as
 * `Today · 14:08` for same-day notes (design `notes-list.png`) and
 * `Jun 13 · 16:47` otherwise. `now` and `todayLabel` are injectable so callers
 * can localize the prefix and tests stay deterministic.
 */
export const formatRemarkTimestamp = (
  value: string,
  now: Date = new Date(),
  todayLabel = "Today",
): string => {
  const date = new Date(value);
  const time = NOTE_TIME_FORMAT.format(date);
  const datePart = isSameCalendarDay(date, now)
    ? todayLabel
    : NOTE_DATE_FORMAT.format(date);
  return `${datePart} · ${time}`;
};
