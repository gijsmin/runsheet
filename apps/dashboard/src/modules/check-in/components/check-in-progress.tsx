import { useTranslation } from "@runsheet/i18n";

type Props = {
  checkedIn: number;
  total: number;
  issues: number;
};

/** One-line check-in progress with a thin meter, above the queue. */
export const CheckInProgress = ({ checkedIn, total, issues }: Props) => {
  const t = useTranslation();
  const pct = total > 0 ? Math.round((checkedIn / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center text-[11.5px]">
        <span className="text-text-2">
          {t("events.checkIn.progress.checkedIn", { checkedIn, total })}
        </span>
        <span className="flex-1" />
        {issues > 0 && (
          <span className="font-medium text-status-orange-fg">
            {t("events.checkIn.progress.issues", { count: issues })}
          </span>
        )}
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-surface-3">
        <div
          className="h-full rounded-full bg-brand"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
