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

/**
 * Single-select active operational date for multi-date events. A bordered
 * segmented control with a raised white active card (brand ring + brand text) —
 * a radiogroup (not tabs: there are no tabpanels, exactly one option is active).
 */
export const CheckInDateSelector = ({
  dates,
  activeDateId,
  timezone,
  onSelect,
}: Props) => {
  const t = useTranslation();
  return (
    <div
      role="radiogroup"
      aria-label={t("events.checkIn.dateSelector.label")}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-border-1 bg-surface-3 p-1"
    >
      {dates.map((date) => {
        const active = date.id === activeDateId;
        return (
          <button
            key={date.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(date.id)}
            className={cn(
              "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-1.5 transition-colors",
              active
                ? "bg-background shadow-sm ring-1 ring-brand/40 ring-inset"
                : "hover:bg-background/50",
            )}
          >
            <span className="flex flex-col items-center gap-0.5">
              <span
                className={cn(
                  "text-xxs uppercase tracking-wide",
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
                  "font-medium text-xs",
                  active ? "text-brand-soft-fg" : "text-text-2",
                )}
              >
                {formatDateShort(date.startsAt, timezone)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
