import * as React from "react";
import { cn } from "../../lib/utils";

/**
 * Itemized summary list — line items, then a divider, then a total. For order
 * totals, checkout summaries, and check-in receipts. Compound and copy-as-prop;
 * uses `dl`/`dt`/`dd` semantics and tabular figures. No shadows.
 */
export const SummaryPanel = React.forwardRef<
  HTMLDListElement,
  React.ComponentPropsWithoutRef<"dl">
>(({ className, ...props }, ref) => (
  <dl
    ref={ref}
    className={cn("flex flex-col gap-2 text-sm", className)}
    {...props}
  />
));
SummaryPanel.displayName = "SummaryPanel";

interface SummaryRowProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Mute the row for secondary lines (fees, discounts, notes). */
  muted?: boolean | undefined;
}

/** A single label/value line within a {@link SummaryPanel}. */
export const SummaryRow = React.forwardRef<HTMLDivElement, SummaryRowProps>(
  ({ label, value, muted = false, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex items-baseline justify-between gap-4", className)}
      {...props}
    >
      <dt className={muted ? "text-muted-foreground" : "text-foreground"}>
        {label}
      </dt>
      <dd
        className={cn(
          "tabular-nums",
          muted ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {value}
      </dd>
    </div>
  ),
);
SummaryRow.displayName = "SummaryRow";

/** Hairline divider between line items and the total. */
export const SummaryDivider = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div">
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("my-0.5 border-border border-t", className)}
    aria-hidden="true"
    {...props}
  />
));
SummaryDivider.displayName = "SummaryDivider";

interface SummaryTotalProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  label: React.ReactNode;
  value: React.ReactNode;
}

/** Emphasized total line for the bottom of a {@link SummaryPanel}. */
export const SummaryTotal = React.forwardRef<HTMLDivElement, SummaryTotalProps>(
  ({ label, value, className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("flex items-baseline justify-between gap-4", className)}
      {...props}
    >
      <dt className="font-medium text-foreground">{label}</dt>
      <dd className="font-semibold text-base text-foreground tabular-nums">
        {value}
      </dd>
    </div>
  ),
);
SummaryTotal.displayName = "SummaryTotal";
