/**
 * Pure attendee-date summary for the detail page header + Record summary.
 *
 * Counts how many of the event's dates (and show days) an attendee attends. The
 * header shows the attending counts ("6 dates · 2 show days"); the Record-summary
 * rows pair them with the event totals ("6 of 17" / "2 of 2"). No React/GraphQL —
 * callers pass plain `{ isShowDay }` lists (attendee `eventDates` + event `dates`).
 */
import { type TranslationKey, translate } from "@runsheet/i18n";

type EventDateLike = { isShowDay: boolean };

export type AttendeeDateSummary = {
  attendingDates: number;
  totalDates: number;
  attendingShowDays: number;
  totalShowDays: number;
};

export const summarizeAttendeeDates = (
  attendeeDates: readonly EventDateLike[],
  eventDates: readonly EventDateLike[],
): AttendeeDateSummary => ({
  attendingDates: attendeeDates.length,
  totalDates: eventDates.length,
  attendingShowDays: attendeeDates.filter((date) => date.isShowDay).length,
  totalShowDays: eventDates.filter((date) => date.isShowDay).length,
});

/** Plural-safe "{count} date(s)" key selector (mirrors `itemsCountLabel`). */
export const datesCountLabel = (
  count: number,
): { key: TranslationKey; params: { count: number } } =>
  count === 1
    ? { key: "attendees.detail.page.datesCount", params: { count } }
    : { key: "attendees.detail.page.datesCountPlural", params: { count } };

/** Plural-safe "{count} show day(s)" key selector. */
export const showDaysCountLabel = (
  count: number,
): { key: TranslationKey; params: { count: number } } =>
  count === 1
    ? { key: "attendees.detail.page.showDaysCount", params: { count } }
    : { key: "attendees.detail.page.showDaysCountPlural", params: { count } };

/**
 * Header meta line, e.g. "6 dates · 2 show days". Returns `null` for single/zero-
 * date events (the concept is meaningless when the attendee attends at most one
 * date), and drops the show-days segment when the event has no show days.
 */
export const formatAttendeeDatesMeta = (
  summary: AttendeeDateSummary,
): string | null => {
  if (summary.totalDates <= 1) return null;
  const dates = datesCountLabel(summary.attendingDates);
  const datesText = translate(dates.key, dates.params);
  if (summary.totalShowDays <= 0) return datesText;
  const showDays = showDaysCountLabel(summary.attendingShowDays);
  return `${datesText} · ${translate(showDays.key, showDays.params)}`;
};
