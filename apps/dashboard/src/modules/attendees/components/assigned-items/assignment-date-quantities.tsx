import { useTranslation } from "@runsheet/i18n";
import { Input } from "@runsheet/ui/components/ui/input";
import { useState } from "react";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { DATE_CHIP_MAX } from "@/modules/attendees/lib/assigned-items-constants";

/** A selected date a per-date quantity can be set for. */
export type AssignmentDateOption = {
  id: string;
  label: string;
};

/**
 * Compact per-date quantity rows — one `date … stepper` row per SELECTED date,
 * with a filter when there are many dates. Deliberately NOT a bordered card: it
 * renders as plain rows so the composer stays calm. The composer owns the
 * "Quantity per date" label and the uniform ⇄ per-date mode link. Pure: state +
 * the resolved quantities live in the composer.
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
  const [query, setQuery] = useState("");

  const showFilter = dates.length > DATE_CHIP_MAX;
  const trimmed = query.trim().toLowerCase();
  const visibleDates =
    showFilter && trimmed
      ? dates.filter((date) => date.label.toLowerCase().includes(trimmed))
      : dates;

  return (
    <div className="flex flex-col gap-1">
      {showFilter ? (
        <Input
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("attendees.items.perDateSearchPlaceholder")}
          className="h-8 text-xs"
        />
      ) : null}
      <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
        {visibleDates.map((date) => (
          <div
            key={date.id}
            className="flex items-center justify-between gap-2"
          >
            <span className="min-w-0 truncate text-text-2 text-xs">
              {date.label}
            </span>
            <QuantityStepper
              value={value[date.id] ?? uniformQuantity}
              min={1}
              disabled={disabled}
              onChange={(next) => onChange({ ...value, [date.id]: next })}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
