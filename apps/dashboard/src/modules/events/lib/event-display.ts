import type { useTranslation } from "@runsheet/i18n";
import type { EventsIndexEvent } from "@/modules/events/api/use-events-index-query";

type Translate = ReturnType<typeof useTranslation>;

/** Returns display metadata for an event's status badge. */
export const getEventStatusDisplay = (
  event: Pick<EventsIndexEvent, "status" | "scheduleState">,
): {
  labelKey:
    | "events.status.draft"
    | "events.status.upcoming"
    | "events.status.active"
    | "events.status.past"
    | "events.status.archived";
  className: string;
  dotClassName: string;
} => {
  if (event.status === "ARCHIVED") {
    return {
      labelKey: "events.status.archived",
      className: "bg-muted text-text-2",
      dotClassName: "bg-muted-foreground",
    };
  }
  if (event.status === "DRAFT") {
    return {
      labelKey: "events.status.draft",
      className: "bg-muted text-text-2",
      dotClassName: "bg-muted-foreground",
    };
  }
  if (event.scheduleState === "UPCOMING") {
    return {
      labelKey: "events.status.upcoming",
      className: "bg-brand-soft text-brand-soft-fg",
      dotClassName: "bg-brand",
    };
  }
  if (event.scheduleState === "PAST") {
    return {
      labelKey: "events.status.past",
      className: "bg-muted text-text-2",
      dotClassName: "bg-muted-foreground",
    };
  }
  return {
    labelKey: "events.status.active",
    className: "bg-status-green-soft text-status-green-fg",
    dotClassName: "bg-status-green",
  };
};

/** Formats an event date range for the events table. */
export const formatDateSummary = (
  dates: readonly EventsIndexEvent["dates"][number][],
  timezone: string,
  t: Translate,
): { primary: string; secondary: string } => {
  const first = dates[0];
  if (!first) {
    return {
      primary: t("events.index.table.noDates"),
      secondary: t("events.index.table.noDatesHint"),
    };
  }
  const last = dates[dates.length - 1] ?? first;
  const startsAt = new Date(first.startsAt);
  const endsAt = new Date(last.endsAt);
  const primary = `${formatEventDate(startsAt, timezone)} \u00b7 ${formatEventTime(
    startsAt,
    timezone,
  )}`;
  const secondary = sameCalendarDay(startsAt, endsAt, timezone)
    ? formatEventTime(endsAt, timezone)
    : `${formatEventDate(endsAt, timezone)} \u00b7 ${formatEventTime(
        endsAt,
        timezone,
      )}`;

  return {
    primary,
    secondary: t("events.index.table.endsAt", { value: secondary }),
  };
};

/** Derives the fallback description shown under an event name. */
export const getEventDescription = (
  event: EventsIndexEvent,
  t: Translate,
): string => {
  if (event.status === "DRAFT") return t("events.index.table.draftDescription");
  if (event.dates.length > 1) return t("events.index.table.multiDay");
  if (event.dates.length === 1) return t("events.index.table.singleDay");
  return t("events.index.table.noDescription");
};

/** Formats an event date for compact table and mobile rows. */
export const formatEventDate = (date: Date, timezone: string): string =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);

/** Formats an event time in its configured timezone. */
export const formatEventTime = (date: Date, timezone: string): string =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

/** Returns whether two dates fall on the same calendar day in a timezone. */
export const sameCalendarDay = (
  left: Date,
  right: Date,
  timezone: string,
): boolean =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(left) ===
  new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(right);

/** Formats relative update timestamps for the events table. */
export const formatUpdatedAt = (value: string, t: Translate): string => {
  const updatedAt = new Date(value).getTime();
  if (!Number.isFinite(updatedAt)) return t("events.index.table.unknown");
  const diffMs = Date.now() - updatedAt;
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diffMs < minute) return t("events.index.updated.justNow");
  if (diffMs < hour) {
    return t("events.index.updated.minutesAgo", {
      count: Math.max(1, Math.floor(diffMs / minute)),
    });
  }
  if (diffMs < day) {
    return t("events.index.updated.hoursAgo", {
      count: Math.floor(diffMs / hour),
    });
  }
  if (diffMs < 2 * day) return t("events.index.updated.yesterday");
  if (diffMs < 7 * day) {
    return t("events.index.updated.daysAgo", {
      count: Math.floor(diffMs / day),
    });
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
};

/** Derives a short fallback label for event image placeholders. */
export const deriveEventInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return (words[0] ?? "?").slice(0, 2).toUpperCase();
  return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
};
