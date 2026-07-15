const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Compact relative time for "last synced" style labels. `now` is passed in so
 * the function stays pure and testable. Falls back to an absolute date beyond a
 * week. Future/near-zero deltas read as "just now".
 */
export const formatRelativeTime = (iso: string, nowMs: number): string => {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "unknown";
  const delta = nowMs - then;
  if (delta < MINUTE) return "just now";
  if (delta < HOUR) {
    const minutes = Math.floor(delta / MINUTE);
    return `${minutes} min ago`;
  }
  if (delta < DAY) {
    const hours = Math.floor(delta / HOUR);
    return `${hours} h ago`;
  }
  if (delta < 7 * DAY) {
    const days = Math.floor(delta / DAY);
    return `${days} d ago`;
  }
  return new Date(then).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
};
