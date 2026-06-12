/**
 * Shared date/time formatters for the attendee detail surface. The page is
 * English-only design copy, so dates use a fixed en-US locale (matching the
 * approved reference) formatted in the event timezone. Extracted here so the
 * view-model adapter and the activity → history mapper share one formatter.
 */

export const shortDate = (iso: string, timeZone: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  }).format(new Date(iso));

export const shortDateTime = (iso: string, timeZone: string): string =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(new Date(iso));
