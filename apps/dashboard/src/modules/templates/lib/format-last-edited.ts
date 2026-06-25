/**
 * Buckets a template's `updatedAt` into the "Last edited" wording from the
 * design: "Today, HH:MM", "Yesterday", "{n} days ago", "Last week", then an
 * absolute date. Bucketing is by local calendar day so "Today" means the same
 * day rather than "within 24h". Pure and `now`-injected for deterministic
 * tests; the cell resolves the descriptor to copy with `useTranslation` and
 * falls back to the shared `formatAbsoluteDate` for the `absolute` bucket.
 *
 * Intentionally separate from the events module's `formatUpdatedAt` — that
 * helper uses elapsed-time wording (no "Today, HH:MM" / "Last week") and lives
 * behind the events i18n namespace; cross-module imports are discouraged.
 */
export type LastEditedDescriptor =
  | { kind: "today"; time: string }
  | { kind: "yesterday" }
  | { kind: "daysAgo"; count: number }
  | { kind: "lastWeek" }
  | { kind: "absolute" };

const DAY_MS = 86_400_000;

const startOfLocalDay = (ms: number): number => {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

const formatTime = (ms: number): string =>
  new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ms));

export const describeLastEdited = (
  value: string,
  now: number,
): LastEditedDescriptor => {
  const editedAt = new Date(value).getTime();
  if (!Number.isFinite(editedAt)) return { kind: "absolute" };

  const dayDiff = Math.round(
    (startOfLocalDay(now) - startOfLocalDay(editedAt)) / DAY_MS,
  );

  if (dayDiff <= 0) return { kind: "today", time: formatTime(editedAt) };
  if (dayDiff === 1) return { kind: "yesterday" };
  if (dayDiff <= 6) return { kind: "daysAgo", count: dayDiff };
  if (dayDiff <= 13) return { kind: "lastWeek" };
  return { kind: "absolute" };
};
