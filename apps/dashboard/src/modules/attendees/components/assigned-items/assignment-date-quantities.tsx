import { useTranslation } from "@runsheet/i18n";
import { Checkbox } from "@runsheet/ui/components/ui/checkbox";
import { Input } from "@runsheet/ui/components/ui/input";
import { useId, useState } from "react";
import { QuantityStepper } from "@/modules/attendees/components/assigned-items/quantity-stepper";
import { DATE_CHIP_MAX } from "@/modules/attendees/lib/assigned-items-constants";

/** A selected date a per-date quantity can be set for. */
export type AssignmentDateOption = {
  id: string;
  label: string;
};

/**
 * Optional per-date quantity override for a date-limited assignment. Off by
 * default — a single uniform quantity then applies to every selected date.
 * Turning it on reveals a compact quantity input per SELECTED date (seeded from
 * the uniform value); when there are many dates a filter narrows the list so the
 * control never becomes a wall. Pure/presentational: state + the resolved
 * quantities live in the composer.
 */
export const AssignmentDateQuantities = ({
  dates,
  uniformQuantity,
  value,
  customized,
  onCustomizedChange,
  onChange,
  disabled = false,
}: {
  /** The currently selected dates (≥ 2 — a single date uses the uniform stepper). */
  dates: readonly AssignmentDateOption[];
  uniformQuantity: number;
  /** Per-date overrides; a missing entry falls back to `uniformQuantity`. */
  value: Record<string, number>;
  customized: boolean;
  onCustomizedChange: (next: boolean) => void;
  onChange: (next: Record<string, number>) => void;
  disabled?: boolean | undefined;
}) => {
  const t = useTranslation();
  const toggleId = useId();
  const [query, setQuery] = useState("");

  const showFilter = dates.length > DATE_CHIP_MAX;
  const trimmed = query.trim().toLowerCase();
  const visibleDates =
    showFilter && trimmed
      ? dates.filter((date) => date.label.toLowerCase().includes(trimmed))
      : dates;

  return (
    <div className="grid gap-2">
      <label
        htmlFor={toggleId}
        className="flex w-fit cursor-pointer items-center gap-2 text-[11.5px] text-text-2"
      >
        <Checkbox
          id={toggleId}
          checked={customized}
          disabled={disabled}
          onCheckedChange={(next) => onCustomizedChange(next === true)}
        />
        {t("attendees.items.customizePerDate")}
      </label>

      {customized ? (
        <div className="grid gap-1.5 rounded-lg border border-border-2 p-2">
          {showFilter ? (
            <Input
              value={query}
              disabled={disabled}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("attendees.items.perDateSearchPlaceholder")}
              className="h-8 text-xs"
            />
          ) : null}
          <div className="grid max-h-56 gap-1 overflow-y-auto">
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
      ) : null}
    </div>
  );
};
