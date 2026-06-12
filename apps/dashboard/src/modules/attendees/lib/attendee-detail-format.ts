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

/**
 * Returns the later of two ISO timestamps. The attendee record's `updatedAt`
 * only moves on direct field edits, so "Last updated" goes stale when an item,
 * remark, or related change (recorded in the activity feed) is more recent.
 * `base` (the record's own `updatedAt`) is the floor; `candidate` (the latest
 * activity timestamp) wins only when it is strictly later. A missing or
 * unparseable candidate is ignored, so callers can pass `rows[0]?.createdAt`.
 */
export const pickLatestIso = (
  base: string,
  candidate?: string | null,
): string => {
  if (!candidate) return base;
  const candidateMs = new Date(candidate).getTime();
  if (Number.isNaN(candidateMs)) return base;
  return candidateMs > new Date(base).getTime() ? candidate : base;
};
