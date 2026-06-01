import { XIcon } from "lucide-react";
import type * as React from "react";
import { Button } from "../../components/ui/button";
import { cn } from "../../lib/utils";

/** Active filter strip for removable query/filter chips. */
export const ActiveFilters = ({
  className,
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="data-table-active-filters"
    className={cn("flex min-w-0 flex-wrap items-center gap-2", className)}
    {...props}
  />
);

/** Removable filter chip; callers own filter state mutations. */
export const FilterChip = ({
  className,
  label,
  value,
  onRemove,
  ...props
}: React.ComponentProps<"span"> & {
  label: string;
  value: React.ReactNode;
  onRemove?: (() => void) | undefined;
}) => (
  <span
    data-slot="data-table-filter-chip"
    className={cn(
      "inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-sm text-text-2",
      className,
    )}
    {...props}
  >
    <span className="text-text-3">{label}:</span>
    <span className="text-foreground">{value}</span>
    {onRemove ? (
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label={`Remove ${label} filter`}
        onClick={onRemove}
      >
        <XIcon aria-hidden="true" />
      </Button>
    ) : null}
  </span>
);
