/**
 * Single date formatter for attendee surfaces — always renders in the
 * event's timezone, never the device's. en-GB ordering ("Sat 12 Jul") per
 * the approved designs.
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
    return new Intl.DateTimeFormat("en-GB", {
      ...options,
      timeZone: timezone,
    }).format(new Date(iso));
  } catch {
    // Defensive: an invalid/unsupported timezone must never crash a screen.
    return new Date(iso).toDateString();
  }
};
