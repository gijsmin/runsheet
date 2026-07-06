export type EventHeaderDateInput = {
  startsAt: Date | string;
  isShowDay: boolean;
};

const toDate = (value: Date | string): Date | null => {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatPart = (
  date: Date,
  timeZone: string | null | undefined,
  options: Intl.DateTimeFormatOptions,
): string => {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      ...options,
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-GB", options).format(date);
  }
};

/** Formats the briefing header date range from show days only. */
export const formatEventHeaderDateLabel = (
  dates: readonly EventHeaderDateInput[],
  timeZone: string | null | undefined,
): string | null => {
  const showDays = dates
    .filter((date) => date.isShowDay)
    .map((date) => toDate(date.startsAt))
    .filter((date): date is Date => date !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  const first = showDays[0];
  if (!first) return null;
  const last = showDays.at(-1) ?? first;
  const dateKey = (date: Date) =>
    formatPart(date, timeZone, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  if (dateKey(first) === dateKey(last)) {
    return formatPart(first, timeZone, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }
  const firstMonth = formatPart(first, timeZone, { month: "long" });
  const lastMonth = formatPart(last, timeZone, { month: "long" });
  const firstYear = formatPart(first, timeZone, { year: "numeric" });
  const lastYear = formatPart(last, timeZone, { year: "numeric" });
  const firstDay = formatPart(first, timeZone, { day: "numeric" });
  const lastDay = formatPart(last, timeZone, { day: "numeric" });
  if (firstMonth === lastMonth && firstYear === lastYear) {
    return `${firstDay}-${lastDay} ${lastMonth} ${lastYear}`;
  }
  const firstLabel = formatPart(first, timeZone, {
    day: "numeric",
    month: "long",
    ...(firstYear === lastYear ? {} : { year: "numeric" }),
  });
  const lastLabel = formatPart(last, timeZone, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return `${firstLabel}-${lastLabel}`;
};
