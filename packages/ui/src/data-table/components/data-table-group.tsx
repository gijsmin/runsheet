import { ChevronRightIcon } from "lucide-react";
import type * as React from "react";
import { cn } from "../../lib/utils";
import type { DataTableGroupTone } from "../lib/types";

const GROUP_TONE_CLASS: Record<DataTableGroupTone, string> = {
  neutral: "bg-muted",
  warning: "bg-status-yellow-soft",
  success: "bg-status-green-soft",
  brand: "bg-brand-soft",
  danger: "bg-status-red-soft",
};

/** Group wrapper for status/list grouped table rows. */
export const Group = ({
  className,
  ...props
}: React.ComponentProps<"section">) => (
  <section
    data-slot="data-table-group"
    className={cn("flex min-w-0 flex-col", className)}
    {...props}
  />
);

type GroupHeaderProps = {
  icon?: React.ReactNode;
  title: React.ReactNode;
  count?: React.ReactNode;
  tone?: DataTableGroupTone | undefined;
  action?: React.ReactNode;
  /** When true the header is a toggle: keyboard-operable with `aria-expanded`. */
  collapsible?: boolean | undefined;
  /** Current expanded state; drives the chevron and `aria-expanded`. */
  isExpanded?: boolean | undefined;
  /** Toggle handler invoked on click and on Enter/Space when collapsible. */
  onToggle?: (() => void) | undefined;
  /**
   * Accessible label for the toggle. Pass a plain string built from the group
   * label (+ count) so screen readers announce the section even when `title`
   * is a rich node. Required for collapsible headers to be self-describing.
   */
  ariaLabel?: string | undefined;
};

/**
 * Group header with optional leading icon and count. When `collapsible` is set
 * it renders as a `<button>` so it is keyboard-operable (Enter/Space toggle via
 * native button semantics), exposes `aria-expanded`, and shows a rotating
 * chevron. Static (non-collapsible) headers stay a plain `div`.
 */
export const GroupHeader = ({
  className,
  icon,
  title,
  count,
  tone = "neutral",
  action,
  collapsible = false,
  isExpanded = true,
  onToggle,
  ariaLabel,
  ...props
}: Omit<React.ComponentProps<"div">, keyof GroupHeaderProps> &
  GroupHeaderProps) => {
  const sharedClassName = cn(
    "mx-3 mt-2 mb-0.5 flex min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm",
    GROUP_TONE_CLASS[tone],
    className,
  );

  const label = (
    <>
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span className="min-w-0 truncate font-medium text-foreground">
        {title}
      </span>
      {count !== undefined && count !== null ? (
        <span className="text-text-3 tabular-nums">{count}</span>
      ) : null}
    </>
  );

  // Collapsible: the toggle is a `<button>` over the chevron + label so it is
  // keyboard-operable with `aria-expanded`. The action sits outside the button
  // (sibling) to avoid nesting interactive controls.
  if (collapsible) {
    return (
      <div
        data-slot="data-table-group-header"
        data-tone={tone}
        className={cn(sharedClassName, "gap-0 py-0 pr-3 pl-0")}
        {...props}
      >
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-label={ariaLabel}
          onClick={onToggle}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 rounded-lg py-2 pr-2 pl-3 text-left",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          )}
        >
          <ChevronRightIcon
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-text-3 transition-transform",
              isExpanded && "rotate-90",
            )}
          />
          {label}
        </button>
        {action ? <span className="ml-auto shrink-0">{action}</span> : null}
      </div>
    );
  }

  return (
    <div
      data-slot="data-table-group-header"
      data-tone={tone}
      className={sharedClassName}
      {...props}
    >
      {label}
      {action ? <span className="ml-auto shrink-0">{action}</span> : null}
    </div>
  );
};
