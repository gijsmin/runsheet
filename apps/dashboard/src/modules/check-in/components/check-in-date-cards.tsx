import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { CheckIcon } from "lucide-react";
import { formatClock } from "../lib/check-in-format";

export type CheckInDateCard = {
  id: string;
  label: string;
  attending: boolean;
  /** ISO timestamp when the active check-in was recorded against this date. */
  checkedInAt: string | null;
  isActive: boolean;
};

type Props = {
  cards: CheckInDateCard[];
  timezone: string;
};

/**
 * Per-date attendance strip (multi-date only). A check marker means the
 * attendee has an active check-in recorded against this date. Check-ins are
 * per-date: the backend keeps one ACTIVE check-in per attendee per event date
 * (partial uniques in `check_ins`), so several dates can be marked at once.
 */
export const CheckInDateCards = ({ cards, timezone }: Props) => {
  const t = useTranslation();
  return (
    <div className="flex flex-wrap gap-2">
      {cards.map((card) => (
        <div
          key={card.id}
          className={cn(
            "flex min-w-[72px] flex-col gap-0.5 rounded-lg border px-2.5 py-1.5",
            card.isActive
              ? "border-brand bg-brand-soft"
              : "border-border-1 bg-background",
            !card.attending && "opacity-60",
          )}
        >
          <span className="text-xxs text-text-3 uppercase tracking-wide">
            {card.label}
          </span>
          <span className="flex items-center gap-1 font-medium text-xs text-text-1">
            {card.checkedInAt ? (
              <>
                <CheckIcon className="size-3 text-brand" />
                {formatClock(card.checkedInAt, timezone)}
              </>
            ) : card.attending ? (
              t("events.checkIn.dateCard.notIn")
            ) : (
              t("events.checkIn.dateCard.none")
            )}
          </span>
        </div>
      ))}
    </div>
  );
};
