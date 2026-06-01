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
};

export type SeedDateWindow = {
  name: string;
  startsAt: Date;
  endsAt: Date;
  isShowDay: boolean;
};

/** Expands a plan into a consecutive list of named seed date windows. */
export const buildSeedDateRange = (plan: SeedDatePlan): SeedDateWindow[] =>
  Array.from({ length: plan.count }, (_unused, index) => {
    const dayOffset = plan.startDayOffset + index;
    const label = index + 1;
    return {
      name: plan.count === 1 ? plan.prefix : `${plan.prefix} ${label}`,
      startsAt: relativeSeedDate(dayOffset, plan.startHour, plan.startMinute),
      endsAt: relativeSeedDate(dayOffset, plan.endHour, plan.endMinute),
      isShowDay: plan.isShowDay,
    };
  });
