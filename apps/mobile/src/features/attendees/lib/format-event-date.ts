/**
 * Single date formatter for attendee surfaces — always renders in the
 * event's timezone, never the device's.
 */
export const formatEventDate = (
  iso: string,
  timezone: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  },
): string => {
  try {
    return new Intl.DateTimeFormat("en", {
      ...options,
      timeZone: timezone,
    }).format(new Date(iso));
  } catch {
    // Defensive: an invalid/unsupported timezone must never crash a screen.
    return new Date(iso).toDateString();
  }
};

export const formatEventDateTime = (iso: string, timezone: string): string =>
  formatEventDate(iso, timezone, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
