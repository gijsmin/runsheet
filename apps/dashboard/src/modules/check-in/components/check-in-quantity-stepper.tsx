import { useTranslation } from "@runsheet/i18n";
import { cn } from "@runsheet/ui/lib/utils";
import { MinusIcon, PlusIcon } from "lucide-react";

type Props = {
  value: number;
  onChange: (next: number) => void;
  /** Lower bound — the decrement disables at this value. Defaults to 1. */
  min?: number;
  /** Upper bound — the increment disables at this value. Omit for no ceiling. */
  max?: number;
  disabled?: boolean;
  className?: string;
};

/**
 * Compact `[ − n + ]` quantity control shared by the issue row (capped at the
 * issuable count) and the inline assign row (uncapped). Thumb-friendly 28px hit
 * targets; clamps to `[min, max]` so the value can never go below `min`.
 */
export const CheckInQuantityStepper = ({
  value,
  onChange,
  min = 1,
  max,
  disabled = false,
  className,
}: Props) => {
  const t = useTranslation();
  const ceiling = max ?? Number.POSITIVE_INFINITY;

  return (
    <div
      className={cn(
        "flex items-center rounded-md border border-border-2",
        className,
      )}
    >
      <button
        type="button"
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(value - 1, min))}
        className="flex size-8 items-center justify-center text-text-2 disabled:opacity-40"
        aria-label={t("events.checkIn.items.decreaseQuantity")}
      >
        <MinusIcon className="size-3" />
      </button>
      <span className="min-w-6 text-center font-medium text-sm tabular-nums">
        {value}
      </span>
      <button
        type="button"
        disabled={disabled || value >= ceiling}
        onClick={() => onChange(Math.min(value + 1, ceiling))}
        className="flex size-8 items-center justify-center text-text-2 disabled:opacity-40"
        aria-label={t("events.checkIn.items.increaseQuantity")}
      >
        <PlusIcon className="size-3" />
      </button>
    </div>
  );
};
