import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

export interface SegmentedControlOption<T extends string> {
  value: T;
  label: ReactNode;
  /** Optional leading icon element. */
  icon?: ReactNode | undefined;
  /** Native tooltip — e.g. to explain why a disabled option is unavailable. */
  title?: string | undefined;
  disabled?: boolean | undefined;
}

interface SegmentedControlProps<T extends string> {
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  size?: "sm" | "md" | undefined;
  /** Accessible label for the group. */
  ariaLabel?: string | undefined;
  className?: string | undefined;
}

/**
 * Exclusive-choice segmented button bar for filters and view switches
 * (status filter, billing interval). Controlled and presentational. Distinct
 * from `Tabs` — this selects an option, it does not switch tab panels. The
 * active segment reads via a raised surface fill (no shadow, per v2.5 §12).
 */
export const SegmentedControl = <T extends string>({
  options,
  value,
  onValueChange,
  size = "sm",
  ariaLabel,
  className,
}: SegmentedControlProps<T>) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className={cn(
      "inline-flex items-center gap-0.5 rounded-md border border-border bg-sidebar p-0.5",
      className,
    )}
  >
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={active}
          disabled={option.disabled}
          title={option.title}
          onClick={() => onValueChange(option.value)}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-[5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            size === "md" ? "h-8 px-3 text-sm" : "h-6 px-2.5 text-xs",
            active
              ? "bg-background text-foreground shadow"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.icon ? (
            <span className="shrink-0" aria-hidden="true">
              {option.icon}
            </span>
          ) : null}
          {option.label}
        </button>
      );
    })}
  </div>
);
