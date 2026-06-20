import { useTranslation } from "@runsheet/i18n";
import { Progress } from "@runsheet/ui/components/ui/progress";

type Props = {
  checkedIn: number;
  total: number;
  issues: number;
};

/** One-line check-in progress with a thin meter, above the queue. */
export const CheckInProgress = ({ checkedIn, total, issues }: Props) => {
  const t = useTranslation();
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
      <Progress
        value={checkedIn}
        max={total > 0 ? total : 1}
        aria-label={t("events.checkIn.progress.checkedIn", {
          checkedIn,
          total,
        })}
        trackClassName="h-1 bg-surface-3"
        indicatorClassName="bg-brand"
      />
    </div>
  );
};
