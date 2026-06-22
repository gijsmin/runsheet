import { cn } from "@runsheet/ui/lib/utils";
import type { ReactNode } from "react";

export type SegmentedTab<T extends string> = {
  value: T;
  /** Tab body; receives the active flag so callers can tint their own content. */
  render: (active: boolean) => ReactNode;
  ariaLabel?: string | undefined;
};

type Props<T extends string> = {
  ariaLabel: string;
  value: T;
  onValueChange: (value: T) => void;
  tabs: readonly SegmentedTab<T>[];
};

/**
 * Bordered single-select segmented control with a raised white active card (brand
 * ring + brand text) — the check-in date switcher's loud, scannable selector.
 * A radiogroup (not tabs: there are no tabpanels, exactly one option is active).
 */
export const CheckInSegmentedTabs = <T extends string>({
  ariaLabel,
  value,
  onValueChange,
  tabs,
}: Props<T>) => (
  <div
    role="radiogroup"
    aria-label={ariaLabel}
    className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg border border-border-1 bg-surface-3 p-1"
  >
    {tabs.map((tab) => {
      const active = tab.value === value;
      return (
        <button
          key={tab.value}
          type="button"
          role="radio"
          aria-checked={active}
          aria-label={tab.ariaLabel}
          onClick={() => onValueChange(tab.value)}
          className={cn(
            "flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-1.5 transition-colors",
            active
              ? "bg-background shadow-sm ring-1 ring-brand/40 ring-inset"
              : "hover:bg-background/50",
          )}
        >
          {tab.render(active)}
        </button>
      );
    })}
  </div>
);
