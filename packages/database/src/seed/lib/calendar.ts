/** Midnight (local) of the first Saturday at least `minDaysAway` days from `from`. */
export const firstSaturdayAtLeast = (from: Date, minDaysAway: number): Date => {
  const day = new Date(from);
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() + minDaysAway);
  while (day.getDay() !== 6) day.setDate(day.getDate() + 1);
  return day;
};

/**
 * The show weekend's Saturday: the first Saturday at least `weeks` weeks from
 * `from`. A clean "today + N weeks → that weekend" anchor that is always in the
 * future, so seeded show days (and the build-up/build-off derived from them)
 * never drift into the past.
 */
export const saturdayWeeksAhead = (from: Date, weeks: number): Date =>
  firstSaturdayAtLeast(from, weeks * 7);

/** A copy of `day` set to the given local time-of-day. */
export const atTime = (day: Date, hour: number, minute = 0): Date => {
  const d = new Date(day);
  d.setHours(hour, minute, 0, 0);
  return d;
};

/** `day` shifted by `n` days (negative shifts backward). */
export const addDays = (day: Date, n: number): Date => {
  const d = new Date(day);
  d.setDate(d.getDate() + n);
  return d;
};
