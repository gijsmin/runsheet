/** Format a date value as "MMM D, YYYY" with en-US formatting in the host time zone (e.g. "Jan 15, 2026"). */
export const formatAbsoluteDate = (value: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));

/** `YYYY-MM-DD` calendar day of `date` in `timeZone`, for same-day comparisons. */
export const calendarDayKey = (date: Date, timeZone: string): string =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
