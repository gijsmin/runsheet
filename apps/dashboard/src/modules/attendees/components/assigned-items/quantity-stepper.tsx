import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { MinusIcon, PlusIcon } from "lucide-react";

/**
 * Compact `− N +` quantity stepper used in the edit and assign flows. Clamps to
 * `[min, max]`; `min` defaults to 0 so an edit can drop a group to empty (which
 * the orchestration treats as a full removal).
 */
export const QuantityStepper = ({
  value,
  onChange,
  min = 0,
  max = 250,
  disabled = false,
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number | undefined;
  max?: number | undefined;
  disabled?: boolean | undefined;
}) => {
  const t = useTranslation();
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-lg border border-border-2 bg-surface-3 p-0.5"
      data-disabled={disabled || undefined}
    >
      <button
        type="button"
        disabled={disabled || value <= min}
        aria-label={t("attendees.items.quantityDecrease")}
        onClick={() => onChange(clamp(value - 1))}
        className={cn(
          "grid size-6 place-items-center rounded-md text-text-2 transition-colors hover:bg-surface hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent",
        )}
      >
        <MinusIcon className="size-3" aria-hidden />
      </button>
      <span className="min-w-6 text-center font-medium text-sm tabular-nums">
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= max}
        aria-label={t("attendees.items.quantityIncrease")}
        onClick={() => onChange(clamp(value + 1))}
        className={cn(
          "grid size-6 place-items-center rounded-md text-text-2 transition-colors hover:bg-surface hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent",
        )}
      >
        <PlusIcon className="size-3" aria-hidden />
      </button>
    </span>
  );
};
