// Dashboard locale selection is not exposed yet, so note timestamps follow the
// current English-only dashboard behavior.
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
