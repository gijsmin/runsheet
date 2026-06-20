import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { eventDateLabel, formatDateShort } from "../lib/check-in-format";
import { CheckInSegmentedTabs } from "./check-in-segmented-tabs";

export type CheckInDateOption = {
  id: string;
  name: string | null;
  startsAt: string;
  isShowDay: boolean;
};

type Props = {
  dates: CheckInDateOption[];
  activeDateId: string | null;
  timezone: string;
  onSelect: (dateId: string) => void;
};

/** Single-select active operational date for multi-date events. */
export const CheckInDateSelector = ({
  dates,
  activeDateId,
  timezone,
  onSelect,
}: Props) => {
  const t = useTranslation();
  return (
    <CheckInSegmentedTabs
      ariaLabel={t("events.checkIn.dateSelector.label")}
      value={activeDateId ?? ""}
      onValueChange={onSelect}
      tabs={dates.map((date) => ({
        value: date.id,
        render: (active) => (
          <span className="flex flex-col items-center gap-0.5">
            <span
              className={cn(
                "text-[9.5px] uppercase tracking-wide",
                active ? "text-brand-soft-fg" : "text-text-3",
              )}
            >
              {eventDateLabel(
                { name: date.name, startsAt: date.startsAt },
                timezone,
              )}
            </span>
            <span
              className={cn(
                "font-medium text-[12.5px]",
                active ? "text-brand-soft-fg" : "text-text-2",
              )}
            >
              {formatDateShort(date.startsAt, timezone)}
            </span>
          </span>
        ),
      }))}
    />
  );
};
