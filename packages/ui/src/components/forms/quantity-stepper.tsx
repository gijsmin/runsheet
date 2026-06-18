import { MinusIcon, PlusIcon } from "lucide-react";
import * as React from "react";
import { cn } from "../../lib/utils";

interface QuantityStepperProps {
  /** Current value (controlled). */
  value: number;
  /** Called with the next clamped value when either button is pressed. */
  onValueChange: (next: number) => void;
  min?: number | undefined;
  max?: number | undefined;
  /** Increment/decrement amount. Defaults to 1. */
  step?: number | undefined;
  disabled?: boolean | undefined;
  size?: "sm" | "md" | undefined;
  /** Accessible label for the decrement button. */
  decrementLabel?: string | undefined;
  /** Accessible label for the increment button. */
  incrementLabel?: string | undefined;
  /** Accessible label for the value readout. */
  valueLabel?: string | undefined;
  className?: string | undefined;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * Controlled `−/value/+` stepper for quantity controls (order carts, allocation
 * cells, item issuing). Pure and presentational: it clamps to `min`/`max` and
 * disables at the bounds, but holds no internal state — debounce/optimistic save
 * logic stays at the call site. v2.5 dashboard scale; no shadows.
 */
export const QuantityStepper = React.forwardRef<
  HTMLDivElement,
  QuantityStepperProps
>(
  (
    {
      value,
      onValueChange,
      min = 0,
      max = Number.POSITIVE_INFINITY,
      step = 1,
      disabled = false,
      size = "sm",
      decrementLabel = "Decrease",
      incrementLabel = "Increase",
      valueLabel = "Quantity",
      className,
    },
    ref,
  ) => {
    const atMin = value <= min;
    const atMax = value >= max;
    const buttonClass = cn(
      "flex items-center justify-center text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40",
      size === "md" ? "size-8" : "size-6",
    );
    const iconClass = size === "md" ? "size-4" : "size-3";

    const stepBy = (delta: number) => {
      const next = clamp(value + delta, min, max);
      if (next !== value) onValueChange(next);
    };

    return (
      <div
        ref={ref}
        className={cn(
          "inline-flex shrink-0 items-center overflow-hidden rounded-md border border-border bg-background",
          className,
        )}
      >
        <button
          type="button"
          className={buttonClass}
          disabled={disabled || atMin}
          aria-label={decrementLabel}
          onClick={() => stepBy(-step)}
        >
          <MinusIcon className={iconClass} aria-hidden="true" />
        </button>
        <output
          aria-label={valueLabel}
          className={cn(
            "grid place-items-center border-border border-x px-1 font-medium tabular-nums text-foreground",
            size === "md" ? "h-8 min-w-10 text-base" : "h-6 min-w-8 text-sm",
          )}
        >
          {value}
        </output>
        <button
          type="button"
          className={buttonClass}
          disabled={disabled || atMax}
          aria-label={incrementLabel}
          onClick={() => stepBy(step)}
        >
          <PlusIcon className={iconClass} aria-hidden="true" />
        </button>
      </div>
    );
  },
);
QuantityStepper.displayName = "QuantityStepper";
