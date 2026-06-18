import type { ReactNode } from "react";
import { cn } from "../../lib/utils";
import { TabCountBadge } from "./tab-count-badge";

export interface TabNavItem {
  value: string;
  label: ReactNode;
  /** Optional leading icon element. */
  icon?: ReactNode | undefined;
  /** Optional trailing count badge. */
  count?: number | undefined;
  disabled?: boolean | undefined;
}

interface TabNavProps {
  items: readonly TabNavItem[];
  value: string;
  onValueChange: (value: string) => void;
  orientation?: "horizontal" | "vertical" | undefined;
  /** Accessible label for the tablist. */
  ariaLabel?: string | undefined;
  className?: string | undefined;
}

/**
 * Icon-led tab navigation with optional count badges and a layout switch —
 * horizontal underline bar (page headers) or vertical rail (settings sidebars).
 * Emits the selected value; consumers render the matching panel. For plain
 * text-only tabs tied to panels, use the `Tabs` primitive instead.
 */
export const TabNav = ({
  items,
  value,
  onValueChange,
  orientation = "horizontal",
  ariaLabel,
  className,
}: TabNavProps) => {
  const isVertical = orientation === "vertical";
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      aria-orientation={orientation}
      className={cn(
        isVertical
          ? "flex flex-col gap-0.5"
          : "flex items-center gap-1 border-border border-b",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => onValueChange(item.value)}
            className={cn(
              "inline-flex items-center gap-2 font-medium text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              isVertical
                ? cn(
                    "rounded-md px-2.5 py-1.5 text-left",
                    active
                      ? "bg-accent text-primary"
                      : "text-muted-foreground hover:bg-hover hover:text-foreground",
                  )
                : cn(
                    "-mb-px border-b-2 px-1 pb-2.5",
                    active
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  ),
            )}
          >
            {item.icon ? (
              <span className="shrink-0" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            {item.label}
            {item.count !== undefined ? (
              <TabCountBadge count={item.count} active={active} />
            ) : null}
          </button>
        );
      })}
    </div>
  );
};
