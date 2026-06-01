import { type Locale, translate } from "@runsheet/i18n";

/**
 * Map a future timestamp to a human-readable duration string in `locale`,
 * picking the coarsest unit that produces a non-zero value (minutes < hours <
 * days). Returns "0 minutes"-equivalent for past timestamps.
 */
export const formatRelativeDuration = (
  target: Date,
  locale: Locale,
  now: Date = new Date(),
): string => {
  const diffMs = target.getTime() - now.getTime();
  return formatDurationMinutes(
    Math.max(0, Math.round(diffMs / 60_000)),
    locale,
  );
};

const formatDurationMinutes = (minutes: number, locale: Locale): string => {
  if (minutes < 60) {
    const key =
      minutes === 1 ? "email.duration.minute" : "email.duration.minutes";
    return translate(key, { count: minutes }, locale);
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    const key = hours === 1 ? "email.duration.hour" : "email.duration.hours";
    return translate(key, { count: hours }, locale);
  }
  const days = Math.round(hours / 24);
  const key = days === 1 ? "email.duration.day" : "email.duration.days";
  return translate(key, { count: days }, locale);
};

const localeBcp47: Record<Locale, string> = {
  en: "en-US",
};

/** Locale-aware date formatter; UTC by default for consistent across-recipient output. */
export const formatDateTime = (
  date: Date,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  },
): string => date.toLocaleString(localeBcp47[locale] ?? "en-US", options);

/** Short-form weekday + month-day, e.g. "Wed, May 23". UTC. */
export const formatShortDate = (date: Date, locale: Locale): string =>
  date.toLocaleDateString(localeBcp47[locale] ?? "en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** Relative-from-now phrase like "7 days from now" / "in 30 minutes". */
export const formatRelativeFromNow = (
  target: Date,
  locale: Locale,
  now: Date = new Date(),
): string => {
  const diffMs = target.getTime() - now.getTime();
  const past = diffMs < 0;
  const duration = formatDurationMinutes(
    Math.round(Math.abs(diffMs) / 60_000),
    locale,
  );
  return past ? `${duration} ago` : `${duration} from now`;
};
