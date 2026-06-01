/** Format a date value as "MMM D, YYYY" using the host locale's en-US calendar (e.g. "Jan 15, 2026"). */
export const formatAbsoluteDate = (value: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
