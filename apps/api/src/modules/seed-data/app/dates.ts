/** Returns a seed date relative to today with fixed local time. */
export const relativeSeedDate = (
  daysFromNow: number,
  hour: number,
  minute: number,
): Date => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d;
};

export type SeedDatePlan = {
  prefix: string;
  startDayOffset: number;
  count: number;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  isShowDay: boolean;
  /**
   * Collapse the `count` days into a single ranged window named `prefix` (e.g.
   * one "Build-up" spanning all build-up days) instead of one date per day.
   */
  merge?: boolean;
};

export type SeedDateWindow = {
  name: string;
  startsAt: Date;
  endsAt: Date;
  isShowDay: boolean;
};

/**
 * Expands a plan into named seed date windows: one per day, or — when
 * `plan.merge` is set — a single window named `prefix` spanning the first day's
 * start to the last day's end.
 */
export const buildSeedDateRange = (plan: SeedDatePlan): SeedDateWindow[] => {
  if (plan.merge) {
    const lastDayOffset = plan.startDayOffset + Math.max(plan.count, 1) - 1;
    return [
      {
        name: plan.prefix,
        startsAt: relativeSeedDate(
          plan.startDayOffset,
          plan.startHour,
          plan.startMinute,
        ),
        endsAt: relativeSeedDate(lastDayOffset, plan.endHour, plan.endMinute),
        isShowDay: plan.isShowDay,
      },
    ];
  }
  return Array.from({ length: plan.count }, (_unused, index) => {
    const dayOffset = plan.startDayOffset + index;
    const label = index + 1;
    return {
      name: plan.count === 1 ? plan.prefix : `${plan.prefix} ${label}`,
      startsAt: relativeSeedDate(dayOffset, plan.startHour, plan.startMinute),
      endsAt: relativeSeedDate(dayOffset, plan.endHour, plan.endMinute),
      isShowDay: plan.isShowDay,
    };
  });
};
