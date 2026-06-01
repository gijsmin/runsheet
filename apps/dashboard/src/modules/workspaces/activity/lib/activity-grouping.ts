import type {
  ActivityPeriodLabel,
  ActivityRowForDisplay,
} from "@/modules/workspaces/activity/lib/activity-model";

export const groupActivityByPeriod = <TRow extends ActivityRowForDisplay>(
  rows: readonly TRow[],
  now: Date,
): Array<{ label: ActivityPeriodLabel; rows: TRow[] }> => {
  const today = startOfDay(now).getTime();
  const yesterday = today - 86_400_000;
  const groups = new Map<ActivityPeriodLabel, TRow[]>();
  for (const row of rows) {
    const day = startOfDay(new Date(row.createdAt)).getTime();
    const label =
      day >= today
        ? "activity.period.today"
        : day >= yesterday
          ? "activity.period.yesterday"
          : "activity.period.earlier";
    groups.set(label, [...(groups.get(label) ?? []), row]);
  }
  return Array.from(groups, ([label, groupRows]) => ({
    label,
    rows: groupRows,
  }));
};

const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());
