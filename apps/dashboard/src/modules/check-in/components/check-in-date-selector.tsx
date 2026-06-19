import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { eventDateLabel, formatDateShort } from "../lib/check-in-format";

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
    <div
      role="tablist"
      aria-label={t("events.checkIn.dateSelector.label")}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-border-1 bg-surface-3 p-1"
    >
      {dates.map((date) => {
        const active = date.id === activeDateId;
        return (
          <button
            key={date.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(date.id)}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-md px-2 py-1.5 transition-colors",
              active
                ? "bg-background shadow-sm ring-1 ring-brand/40 ring-inset"
                : "text-text-3 hover:text-text-1",
              !date.isShowDay && !active && "text-text-3",
            )}
          >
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
          </button>
        );
      })}
    </div>
  );
};
