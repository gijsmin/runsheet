import { useTranslation } from "@runsheet/i18n";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";

/** A selected date a per-date quantity can be set for. */
export type AssignmentDateOption = {
  id: string;
  label: string;
  /** Short uppercased weekday, e.g. "FRI". */
  weekday?: string | null;
  /** Compact day label, e.g. "21 Jun" (falls back to `label`). */
  dayLabel?: string | null;
};

/**
 * Per-date quantity table — one compact `weekday · day … stepper` row per
 * SELECTED date inside a bordered container, closed by a muted total row
 * ("{n} dates … {total} total"). Height-constrained + scrollable for the
 * many-date case. Pure: state + the resolved quantities live in the composer;
 * a missing per-date entry falls back to `uniformQuantity`.
 */
export const AssignmentDateQuantities = ({
  dates,
  uniformQuantity,
  value,
  onChange,
  disabled = false,
}: {
  /** The currently selected dates (≥ 2 — a single date uses the uniform stepper). */
  dates: readonly AssignmentDateOption[];
  uniformQuantity: number;
  /** Per-date quantities; a missing entry falls back to `uniformQuantity`. */
  value: Record<string, number>;
  onChange: (next: Record<string, number>) => void;
  disabled?: boolean | undefined;
}) => {
  const t = useTranslation();

  const total = dates.reduce(
    (sum, date) => sum + (value[date.id] ?? uniformQuantity),
    0,
  );

  return (
    <div className="overflow-hidden rounded-lg border border-border-2">
      <div className="max-h-64 divide-y divide-border-1 overflow-y-auto">
        {dates.map((date) => (
          <div
            key={date.id}
            className="flex items-center justify-between gap-3 px-3 py-2"
          >
            <span className="flex min-w-0 items-center gap-3">
              {date.weekday ? (
                <span className="w-8 shrink-0 font-mono text-[11px] text-text-3 uppercase tracking-wide">
                  {date.weekday}
                </span>
              ) : null}
              <span className="min-w-0 truncate font-medium text-foreground text-sm">
                {date.dayLabel ?? date.label}
              </span>
            </span>
            <QuantityStepper
              value={value[date.id] ?? uniformQuantity}
              min={1}
              disabled={disabled}
              size="sm"
              onChange={(next) => onChange({ ...value, [date.id]: next })}
            />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between border-border-2 border-t bg-surface-2 px-3 py-2">
        <span className="text-text-3 text-xs">
          {t("attendees.items.datesCount", { count: dates.length })}
        </span>
        <span className="font-semibold text-foreground text-sm">
          {t("attendees.items.totalCount", { count: total })}
        </span>
      </div>
    </div>
  );
};
