import type * as React from "react";
import { cn } from "../../lib/utils";

/**
 * Itemized summary list — line items, then a divider, then a total. For order
 * totals, checkout summaries, and check-in receipts. Compound and copy-as-prop;
 * uses `dl`/`dt`/`dd` semantics and tabular figures. No shadows.
 */
export const SummaryPanel = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"dl"> & {
  ref?: React.Ref<HTMLDListElement>;
}) => (
  <dl
    ref={ref}
    className={cn("flex flex-col gap-2 text-sm", className)}
    {...props}
  />
);

interface SummaryRowProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  label: React.ReactNode;
  value: React.ReactNode;
  /** Mute the row for secondary lines (fees, discounts, notes). */
  muted?: boolean | undefined;
}

/** A single label/value line within a {@link SummaryPanel}. */
export const SummaryRow = ({
  label,
  value,
  muted = false,
  className,
  ref,
  ...props
}: SummaryRowProps & { ref?: React.Ref<HTMLDivElement> }) => (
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
);

/** Hairline divider between line items and the total. */
export const SummaryDivider = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & {
  ref?: React.Ref<HTMLDivElement>;
}) => (
  <div
    ref={ref}
    className={cn("my-0.5 border-border border-t", className)}
    aria-hidden="true"
    {...props}
  />
);

interface SummaryTotalProps
  extends Omit<React.ComponentPropsWithoutRef<"div">, "children"> {
  label: React.ReactNode;
  value: React.ReactNode;
}

/** Emphasized total line for the bottom of a {@link SummaryPanel}. */
export const SummaryTotal = ({
  label,
  value,
  className,
  ref,
  ...props
}: SummaryTotalProps & { ref?: React.Ref<HTMLDivElement> }) => (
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
);
