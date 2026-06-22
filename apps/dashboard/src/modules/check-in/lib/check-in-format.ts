/** Timezone-aware display formatting for the check-in surface (pure, Intl-only). */

/**
 * Clock time in the event timezone, e.g. "08:10". Accepts an ISO string or epoch
 * millis; empty string for null/invalid input (so a bad timestamp never renders
 * literal "Invalid Date").
 */
export const formatClock = (
  value: string | number | null,
  timeZone: string,
): string => {
  if (value == null) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
};

/** Short weekday + day, e.g. "Sat 20". Empty string for an invalid date. */
export const formatDateShort = (startsAt: string, timeZone: string): string => {
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
  }).format(date);
};

/** The active-date label: the date's own name when set, else its short date. */
export const eventDateLabel = (
  date: { name?: string | null; startsAt: string },
  timeZone: string,
): string => date.name?.trim() || formatDateShort(date.startsAt, timeZone);
