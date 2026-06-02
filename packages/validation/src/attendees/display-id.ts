/**
 * Renders an attendee display ID as `${codePrefix}-${displayNumber}`
 * (for example `CRW-42`). No zero-padding, no fixed width. The rendered string
 * is never stored.
 */
export const formatAttendeeDisplayId = (
  codePrefix: string,
  displayNumber: number,
): string => `${codePrefix}-${displayNumber}`;

export type ParsedAttendeeDisplayId =
  | { ok: true; prefix: string; displayNumber: number }
  | { ok: false };

const POSITIVE_INTEGER = /^[1-9][0-9]*$/;

/**
 * Parses a rendered attendee display ID into its prefix and `displayNumber`.
 *
 * Splits on the **last** hyphen, so hyphenated prefixes (e.g. `VIP-CREW-19`)
 * still resolve the trailing number. The display number must be a positive
 * integer with no leading zero. The prefix is preserved for diagnostics only -
 * callers resolve attendees by `(event_id, display_number)`, so a stale prefix
 * (an attendee that moved guestlists) still resolves the correct attendee.
 */
export const parseAttendeeDisplayId = (
  value: string,
): ParsedAttendeeDisplayId => {
  const trimmed = value.trim();
  if (trimmed.length === 0) return { ok: false };

  const lastHyphen = trimmed.lastIndexOf("-");
  const prefix = lastHyphen === -1 ? "" : trimmed.slice(0, lastHyphen);
  const numberPart =
    lastHyphen === -1 ? trimmed : trimmed.slice(lastHyphen + 1);

  if (!POSITIVE_INTEGER.test(numberPart)) return { ok: false };

  const displayNumber = Number.parseInt(numberPart, 10);
  if (!Number.isSafeInteger(displayNumber) || displayNumber <= 0) {
    return { ok: false };
  }

  return { ok: true, prefix: prefix.toUpperCase(), displayNumber };
};
