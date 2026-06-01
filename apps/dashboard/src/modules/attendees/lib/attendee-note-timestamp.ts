// TODO(locale): dashboard is English-only today, so this is hard-coded to en-US.
// Thread the viewer locale through once i18n exposes one (mirrors the activity
// timestamp note in activity-row.tsx).
const NOTE_TIMESTAMP_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Formats a note's created/updated timestamp for the drawer rows. */
export const formatNoteTimestamp = (value: string): string =>
  NOTE_TIMESTAMP_FORMAT.format(new Date(value));
