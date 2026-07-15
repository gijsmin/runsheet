/**
 * Custom-field DATE values are timezone-free calendar dates (YYYY-MM-DD), not
 * instants. These convert to/from a JS Date using LOCAL calendar fields only —
 * never toISOString()/Date.parse(), which would shift the day across the device
 * timezone. Event timezone applies to event-date labels, never to these values.
 */
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Serializes a picked Date to YYYY-MM-DD from its local calendar fields. */
export const toDateValue = (date: Date): string => {
  const year = date.getFullYear().toString().padStart(4, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** Parses YYYY-MM-DD to a local-midnight Date; null when absent or malformed. */
export const fromDateValue = (
  value: string | null | undefined,
): Date | null => {
  if (!value || !DATE_PATTERN.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (year === undefined || month === undefined || day === undefined) {
    return null;
  }
  const date = new Date(year, month - 1, day);
  // Reject overflow (e.g. 2026-02-31 → March): the round-trip must be stable.
  return toDateValue(date) === value ? date : null;
};
