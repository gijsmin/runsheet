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
  const buttonClass =
    "grid h-full w-9 shrink-0 place-items-center text-text-2 transition-colors hover:bg-hover hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <span
      className={cn(
        "inline-flex h-10 items-center overflow-hidden rounded-lg border border-input bg-surface shadow-xs",
        disabled && "opacity-50",
      )}
      data-disabled={disabled || undefined}
    >
      <button
        type="button"
        disabled={disabled || value <= min}
        aria-label={t("attendees.items.quantityDecrease")}
        onClick={() => onChange(clamp(value - 1))}
        className={cn(buttonClass, "rounded-l-lg border-input border-r")}
      >
        <MinusIcon className="size-3.5" aria-hidden />
      </button>
      <span className="min-w-8 px-1 text-center font-medium text-sm tabular-nums">
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= max}
        aria-label={t("attendees.items.quantityIncrease")}
        onClick={() => onChange(clamp(value + 1))}
        className={cn(buttonClass, "rounded-r-lg border-input border-l")}
      >
        <PlusIcon className="size-3.5" aria-hidden />
      </button>
    </span>
  );
};
