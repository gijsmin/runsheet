/**
 * Compact "last updated" rendering for the partners list (design
 * `partners-list.png`): relative for recent edits ("5 hours ago", "Yesterday",
 * "2 days ago"), absolute month/day past a week ("Apr 2"). Pure + locale-stable
 * (en-US) so it is unit-testable; copy is supplied by the caller via the
 * returned descriptor rather than hardcoded here.
 */
export type LastUpdatedDisplay =
  | { kind: "now" }
  | { kind: "hours"; count: number }
  | { kind: "yesterday" }
  | { kind: "days"; count: number }
  | { kind: "absolute"; label: string };

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export const describeLastUpdated = (
  value: string,
  now: Date = new Date(),
): LastUpdatedDisplay => {
  const updated = new Date(value);
  const diffMs = now.getTime() - updated.getTime();
  const days = calendarDaysBetween(updated, now);

  // Same calendar day: "Just now" (< 1h) or an hours count.
  if (days <= 0) {
    if (diffMs < HOUR_MS) return { kind: "now" };
    return { kind: "hours", count: Math.max(1, Math.floor(diffMs / HOUR_MS)) };
  }
  // Prior calendar day reads as "Yesterday" even when < 24h have elapsed.
  if (days === 1) return { kind: "yesterday" };
  if (days < 7) return { kind: "days", count: days };

  return {
    kind: "absolute",
    label: new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(updated),
  };
};

/** Whole UTC calendar days between two dates, ignoring the time of day. Uses
 *  UTC so the relative buckets stay deterministic across runtime timezones. */
const calendarDaysBetween = (from: Date, to: Date): number => {
  const fromMidnight = Date.UTC(
    from.getUTCFullYear(),
    from.getUTCMonth(),
    from.getUTCDate(),
  );
  const toMidnight = Date.UTC(
    to.getUTCFullYear(),
    to.getUTCMonth(),
    to.getUTCDate(),
  );
  return Math.round((toMidnight - fromMidnight) / DAY_MS);
};
