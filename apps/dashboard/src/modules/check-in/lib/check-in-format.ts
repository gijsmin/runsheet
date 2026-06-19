/** Timezone-aware display formatting for the check-in surface (pure, Intl-only). */

/** Clock time in the event timezone, e.g. "08:10". Empty string for null input. */
export const formatClock = (iso: string | null, timeZone: string): string =>
  iso
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date(iso))
    : "";

/** Short weekday + day, e.g. "Sat 20". */
export const formatDateShort = (startsAt: string, timeZone: string): string =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "numeric",
  }).format(new Date(startsAt));

/** The active-date label: the date's own name when set, else its short date. */
export const eventDateLabel = (
  date: { name?: string | null; startsAt: string },
  timeZone: string,
): string => date.name?.trim() || formatDateShort(date.startsAt, timeZone);
