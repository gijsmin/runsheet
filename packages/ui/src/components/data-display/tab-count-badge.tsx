import { cn } from "../../lib/utils";

export type TabCountBadgeTone = "neutral" | "brand";

interface TabCountBadgeProps {
  count: number;
  /** Visual tone. `brand` for the active/selected tab, `neutral` otherwise. */
  tone?: TabCountBadgeTone | undefined;
  /** Convenience for the active tab — same as `tone="brand"`. */
  active?: boolean | undefined;
  className?: string | undefined;
}

/**
 * Small count chip shown beside a tab or filter label (e.g. "Pending · 4"). Pair
 * with {@link TabNav} or the bare `Tabs` triggers. Status-toned variants compose
 * via `className` (e.g. `bg-status-yellow-soft text-status-yellow-fg`).
 */
export const TabCountBadge = ({
  count,
  tone = "neutral",
  active = false,
  className,
}: TabCountBadgeProps) => (
  <span
    className={cn(
      "inline-flex min-w-4 items-center justify-center rounded-full px-1 text-center font-medium text-xxs leading-4 tabular-nums",
      tone === "brand" || active
        ? "bg-accent text-primary"
        : "bg-muted text-muted-foreground",
      className,
    )}
  >
    {count}
  </span>
);
